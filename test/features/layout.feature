# language: es
Característica: Distribución centrada en el chat

  Escenario: Tres columnas de altura completa
    Dado una pantalla de 1366 px de ancho
    Cuando abro la aplicación
    Entonces veo navegación de 260 px, chat flexible y control de agentes de 340 px
    Y el chat no baja de 560 px

  Escenario: Cuatro estados de visualización
    Dado ambos paneles visibles
    Cuando oculto uno, el otro o activo el modo concentración
    Entonces el chat ocupa el espacio liberado
    Y la preferencia se recuerda al recargar
    Y no se abre ninguna conexión nueva con los agentes

  Escenario: Redimensionar con ratón o teclado
    Dado un panel visible
    Cuando arrastro su borde o uso las flechas, Inicio o Fin
    Entonces su ancho cambia dentro de sus límites
    Y se recuerda

  Escenario: Pantallas medianas y pequeñas
    Dado una pantalla de 1024 px
    Entonces el control de agentes se abre como cajón sobre el chat
    Dado una pantalla de 390 px
    Entonces ambos paneles son cajones y Escape los cierra

  Escenario: Aprobación pendiente con el panel cerrado
    Dado el control de agentes oculto
    Cuando un agente pide aprobación
    Entonces el encabezado del chat muestra cuántas hay
    Y al pulsarlo se abre la sección Aprobaciones

  Escenario: Seguir la respuesta solo desde el final
    Dado una respuesta que se está escribiendo
    Cuando estoy cerca del final
    Entonces la vista la sigue
    Pero si subí a leer, la vista no se mueve

  Escenario: Pregunta que detiene a la mesa
    Dado que un agente me hizo una pregunta y la mesa espera
    Cuando ese aviso es lo último de la conversación
    Entonces se ve destacado en ámbar, con borde y brillo

  Escenario: Aura de picos verticales bajo el compositor
    Dado el chat abierto
    Cuando se anima el aura
    Entonces una base blanca y delgada cruza todo el ancho de la columna central
    Y de ella suben picos finos que cambian de altura en su sitio, sin desplazarse en bloque
    Y queda a la vista por debajo del compositor
