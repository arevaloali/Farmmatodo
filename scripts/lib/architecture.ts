import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { isBuiltin } from 'node:module';

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : path.endsWith('.ts') ? [path] : [];
  });
}

export function architectureViolations(projectRoot: string): string[] {
  const sourceRoot = resolve(projectRoot, 'src');
  const configurationPath = ts.findConfigFile(projectRoot, ts.sys.fileExists);
  const configuration = configurationPath
    ? ts.parseJsonConfigFileContent(
        ts.readConfigFile(configurationPath, ts.sys.readFile).config,
        ts.sys,
        dirname(configurationPath),
      ).options
    : { moduleResolution: ts.ModuleResolutionKind.NodeNext, module: ts.ModuleKind.NodeNext };
  const allowed: Record<string, string[]> = {
    domain: ['domain'],
    application: ['application', 'domain', 'infrastructure'],
    infrastructure: ['infrastructure', 'domain'],
    cli: ['cli', 'domain'],
  };
  const violations: string[] = [];
  for (const filename of sourceFiles(sourceRoot)) {
    const layer = relative(sourceRoot, filename).split(/[\\/]/)[0];
    const source = ts.createSourceFile(
      filename,
      readFileSync(filename, 'utf8'),
      ts.ScriptTarget.Latest,
    );
    function checkDependency(dependency: string): void {
      if (isBuiltin(dependency)) {
        if (layer === 'domain' || layer === 'application') {
          violations.push(filename + ': dependencia externa prohibida: ' + dependency);
        }
        return;
      }
      const resolution = ts.resolveModuleName(
        dependency,
        filename,
        configuration,
        ts.sys,
      ).resolvedModule;
      if (!resolution) {
        violations.push(filename + ': dependencia no resuelta: ' + dependency);
        return;
      }
      const target = relative(sourceRoot, resolution.resolvedFileName);
      const external = target.startsWith('..') || resolution.isExternalLibraryImport;
      if (external) {
        if (layer === 'domain' || layer === 'application')
          violations.push(filename + ': dependencia externa prohibida: ' + dependency);
        return;
      }
      const targetLayer = target.split(/[\\/]/)[0];
      if (!allowed[layer]?.includes(targetLayer))
        violations.push(filename + ': dependencia entre capas prohibida: ' + targetLayer);
    }
    function visit(node: ts.Node): void {
      if (
        ts.isImportTypeNode(node) &&
        ts.isLiteralTypeNode(node.argument) &&
        ts.isStringLiteral(node.argument.literal)
      ) {
        checkDependency(node.argument.literal.text);
      }
      if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        checkDependency(node.moduleSpecifier.text);
      }
      if (
        ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
      ) {
        const argument = node.arguments[0];
        if (argument && ts.isStringLiteral(argument)) checkDependency(argument.text);
        else violations.push(filename + ': import dinámico no verificable');
      }
      if (
        layer === 'domain' &&
        ts.isPropertyAccessExpression(node) &&
        ts.isIdentifier(node.expression) &&
        ['process', 'console'].includes(node.expression.text)
      ) {
        violations.push(filename + ': IO global prohibido en dominio');
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  return violations;
}
