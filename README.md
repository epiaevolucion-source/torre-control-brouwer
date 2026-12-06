# Torre de Control Logística — Sanidad Animal

Tablero estático del simulacro de tres días. Permite consultar cortes horarios, alternar entre Jefatura/Supervisión y Gerencia de Operaciones/Dirección, y registrar decisiones sobre las alertas. Los cambios de indicadores por aprobación son parte de la simulación.

Todos los indicadores, alertas, dotaciones, equipos, instalaciones y despachos provienen del prototipo `torre_control_brouwer.html`.

## Ejecutar en la PC

1. Descargá o cloná el proyecto.
2. Abrí `index.html` con doble clic en un navegador actualizado.
3. No hace falta instalar dependencias ni iniciar un servidor.

## Publicar en GitHub Pages

1. Creá un repositorio en GitHub y subí `index.html`, `assets/`, `css/`, `js/` y `README.md` a la rama principal.
2. En el repositorio, abrí **Settings → Pages**.
3. En **Build and deployment**, elegí **Deploy from a branch**, seleccioná la rama principal y la carpeta `/ (root)`, y guardá.
4. Abrí la URL que GitHub Pages muestra en esa sección.

El logo Brouwer se guarda localmente en `assets/logo-brouwer.png`, así que no depende de que el sitio externo esté disponible al abrir la torre.

## Acceso por roles (modo simulación)

- Seleccioná **Eduardo — Jefe de Logística** e ingresá `123` para abrir Jefatura / Logística.
- Seleccioná **Mariano — Gerente de Operaciones** e ingresá `321` para abrir su vista ejecutiva.
- Eduardo conserva las acciones operativas **Aprobar**, **Posponer** y **Descartar**. Mariano no puede ejecutarlas; puede **Solicitar plan a Jefatura**, **Elevar a Dirección** o **Monitorear** cada riesgo.
- La sesión se cierra con el botón **Cerrar sesión**.

Estas claves son de demostración: al ser una aplicación estática, quedan visibles en los archivos JavaScript y solo ocultan la vista en pantalla. No usar para proteger información confidencial. Para autenticación real hace falta un servicio con validación en servidor.




Las tarjetas muestran cada medición junto a un objetivo de referencia exigente pero alcanzable. Estos objetivos fueron propuestos para el simulacro y no representan metas oficiales de Brouwer.


