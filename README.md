# Trasluz

Web y marca de una clínica dental ficticia. Empieza a oscuras, con dientes a contraluz, y se enciende al bajar. Es un sitio estático, sin dependencias ni compilación.

**[Ver la demo](https://trasluz-dental.netlify.app)**

> Proyecto demostrativo. La clínica, los precios y los horarios son inventados, y las fotos son de banco.

![Portada con molares a contraluz y el titular «Vemos venir la caries»](docs/capturas/portada.jpg)

## Qué hace

- **Dientes a contraluz en 3D.** La luz sigue al cursor y se atenúa según el grosor real de cada diente.
- **Prueba de la luz.** El visitante mueve la lámpara y ve cómo una fisura corta la luz o una caries deja sombra.
- **La lámpara se enciende al bajar.** La página pasa de ámbar a la clínica iluminada.
- **Precios desplegables.** Cada tratamiento lleva a la cita con el motivo ya elegido.
- **Cita por WhatsApp.** Ofrece solo días y horas de atención, en hora de Colombia, y redacta el mensaje.
- **Accesible.** Navegación con teclado, respeto por «reducir movimiento» e imágenes fijas si no hay WebGL.

| Fisura | Lámpara |
|---|---|
| ![Molar con una fisura que corta la luz](docs/capturas/fisura.jpg) | ![Odontóloga acomoda la lámpara](docs/capturas/lampara.jpg) |
| ![Galería de la clínica](docs/capturas/clinica.jpg) | ![Formulario de cita](docs/capturas/cita.jpg) |

## Detalles técnicos

- `js/luz.js`: escena en WebGL2 con sombreadores propios.
- `herramientas/dientes.mjs`: genera los modelos de `modelos/dientes.bin`.
- `herramientas/fotos.py`: prepara tamaños y versiones ámbar de las fotos.
- `js/app.js`: contenido, precios y datos del negocio. El WhatsApp se cambia en `NEGOCIO`; los festivos que cambian de fecha se añaden ahí cada año.

## Ejecutarlo

```bash
python -m http.server 8000   # http://localhost:8000
```
