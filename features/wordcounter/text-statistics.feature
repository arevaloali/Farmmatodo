# language: es
@web @wordcounter @regression
Característica: Estadísticas del texto con la configuración predeterminada
  Como persona que revisa un texto
  quiero conocer su extensión y sus palabras más frecuentes
  para evaluar su contenido.

  Antecedentes:
    Dado que el editor está disponible con la configuración predeterminada

  @WC-01 @smoke
  Escenario: Mostrar estadísticas vacías cuando no hay texto
    Cuando analizo el texto ""
    Entonces se muestran 0 palabras y 0 caracteres
    Y no se muestran palabras en la densidad

  @WC-02 @smoke
  Escenario: Ordenar las tres palabras más frecuentes por repeticiones
    Cuando analizo el texto "apple apple apple apple banana banana banana cherry cherry"
    Entonces se muestran 9 palabras y 58 caracteres
    Y las palabras más frecuentes aparecen en este orden:
      | palabra | repeticiones |
      | apple   | 4            |
      | banana  | 3            |
      | cherry  | 2            |

  @WC-03
  Escenario: Agrupar mayúsculas y minúsculas sin contar puntuación como palabras
    Cuando analizo el texto "Apple, apple! APPLE? banana banana cherry."
    Entonces se muestran 6 palabras y 42 caracteres
    Y las palabras más frecuentes aparecen en este orden:
      | palabra | repeticiones |
      | apple   | 3            |
      | banana  | 2            |
      | cherry  | 1            |

  @WC-04
  Escenario: Separar palabras por saltos de línea sin sumarlos como caracteres
    Cuando analizo el siguiente texto:
      """
      apple apple apple
      banana banana
      cherry
      """
    Entonces se muestran 6 palabras y 36 caracteres
    Y las palabras más frecuentes aparecen en este orden:
      | palabra | repeticiones |
      | apple   | 3            |
      | banana  | 2            |
      | cherry  | 1            |

  @WC-05
  Escenario: Mostrar una sola entrada de densidad para una palabra única
    Cuando analizo el texto "farmatodo"
    Entonces se muestra 1 palabra y 9 caracteres
    Y las palabras más frecuentes aparecen en este orden:
      | palabra   | repeticiones |
      | farmatodo | 1            |

  @WC-06
  Escenario: Sustituir las estadísticas anteriores al reemplazar el texto
    Dado que el texto actual es "apple apple banana"
    Cuando reemplazo el contenido por "cherry"
    Entonces se muestra 1 palabra y 6 caracteres
    Y las palabras más frecuentes aparecen en este orden:
      | palabra | repeticiones |
      | cherry  | 1            |

  @WC-07
  Escenario: Limpiar las estadísticas al borrar el texto
    Dado que el texto actual es "apple apple banana"
    Cuando borro todo el contenido
    Entonces se muestran 0 palabras y 0 caracteres
    Y no se muestran palabras en la densidad

  @WC-08 @boundary
  Escenario: Ignorar espacios múltiples al contar palabras
    Cuando analizo el texto "apple  apple   banana"
    Entonces se muestran 3 palabras y 21 caracteres
    Y las palabras más frecuentes aparecen en este orden:
      | palabra | repeticiones |
      | apple   | 2            |
      | banana  | 1            |

  @WC-09 @boundary
  Escenario: No producir palabras cuando el texto contiene solo espacios
    Cuando analizo el texto "   "
    Entonces se muestran 0 palabras y 3 caracteres
    Y no se muestran palabras en la densidad

  @WC-10 @unicode
  Escenario: Mantener las tildes en las palabras frecuentes
    Cuando analizo el texto "café café café árbol árbol limón"
    Entonces se muestran 6 palabras y 32 caracteres
    Y las palabras más frecuentes aparecen en este orden:
      | palabra | repeticiones |
      | café    | 3            |
      | árbol   | 2            |
      | limón   | 1            |

  @WC-11 @defaults
  Escenario: Excluir palabras comunes de la densidad sin excluirlas del total
    Cuando analizo el texto "the the the the apple apple apple banana banana cherry"
    Entonces se muestran 10 palabras y 54 caracteres
    Y las palabras más frecuentes aparecen en este orden:
      | palabra | repeticiones |
      | apple   | 3            |
      | banana  | 2            |
      | cherry  | 1            |

  @WC-12 @ranking
  Escenario: Seleccionar las tres palabras principales entre cinco palabras distintas
    Cuando analizo el texto "apple apple apple apple apple banana banana banana banana cherry cherry cherry mango mango kiwi"
    Entonces se muestran 15 palabras y 95 caracteres
    Y las palabras más frecuentes aparecen en este orden:
      | palabra | repeticiones |
      | apple   | 5            |
      | banana  | 4            |
      | cherry  | 3            |
