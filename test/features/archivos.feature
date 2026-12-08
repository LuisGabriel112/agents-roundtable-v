# language: es
Característica: Interfaces y archivos en el control de agentes

  Escenario: Ver lo que hay en las carpetas de la sala
    Dado una sala con carpeta de trabajo y carpetas adicionales
    Cuando abro la sección "Archivos"
    Entonces veo primero las interfaces HTML ordenadas por ruta
    Y después los adjuntos del chat
    Y después cada carpeta con sus archivos agrupados y en orden alfabético

  Escenario: La lista se mantiene al día
    Dado que la sección "Archivos" está visible
    Cuando cambio de sala o un agente termina su turno
    Entonces la lista se vuelve a leer
    Y también cuando pulso "Actualizar"

  Escenario: Lo privado no aparece ni se abre
    Dado archivos ocultos, llaves, secretos, dependencias y los datos de la Mesa
    Entonces no salen en la lista
    Y pedirlos por su ruta responde 404, igual que salir de la carpeta

  Escenario: Vista previa aislada
    Cuando abro una interfaz
    Entonces carga en otra pestaña con sus estilos y scripts
    Y no puede leer ni escribir nada de la Mesa
    Y el código y los textos se ven como texto

  Escenario: Galería de interfaces
    Dado que hay interfaces HTML en las carpetas de la sala
    Cuando pulso "Ver galería"
    Entonces se abre un panel con una tarjeta por interfaz
    Y cada tarjeta muestra la página real en miniatura, aislada y sin recibir clics

  Escenario: Escoger una interfaz
    Cuando elijo una tarjeta
    Entonces la veo en grande y puedo usarla
    Y puedo volver a la galería o abrirla en otra pestaña
    Y al cerrar el panel las páginas dejan de ejecutarse
