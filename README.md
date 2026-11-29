# AgroAcopio - Fase 1: Backend (PocketBase)

Este repositorio contiene la implementación del servidor central para el proyecto AgroAcopio.

## Estructura del Proyecto

- `backend/pb_hooks/`: Contiene la lógica de negocio (validaciones, máquina de estados, FIFO, etc.).
- `backend/pb_migrations/`: Migraciones para la creación automática de colecciones.
- `backend/pb_data/`: Directorio de datos (incluido en el repo con datos seed).

## Requisitos Previos

1. Descargar el binario de **PocketBase** (v0.22.0 o superior) para tu sistema operativo desde:
   [https://pocketbase.io/docs/](https://pocketbase.io/docs/)
2. Descomprimir el binario en la carpeta `backend/`.

## Ejecución del Servidor

Para iniciar el servidor con las configuraciones y datos incluidos, ejecuta el siguiente comando desde la raíz del proyecto:

```bash
./backend/pocketbase serve --dir=./backend/pb_data --hooksDir=./backend/pb_hooks --migrationsDir=./backend/pb_migrations
```

Si estás en Windows:
```powershell
.\backend\pocketbase.exe serve --dir=.\backend\pb_data --hooksDir=.\backend\pb_hooks --migrationsDir=.\backend\pb_migrations
```

## Credenciales de Administrador

Al ejecutar por primera vez, puedes acceder al panel de administración en `http://127.0.0.1:8090/_/` y crear tu cuenta de administrador inicial. Los datos de prueba ya estarán cargados en las colecciones.

## Endpoints Principales

- `GET /api/collections/productos/records`: Catálogo de productos.
- `GET /api/collections/productores/records`: Listado de productores.
- `POST /api/collections/lotes/records`: Anunciar un nuevo lote.
- `PATCH /api/collections/lotes/records/:id`: Actualizar estado de un lote (máquina de estados implementada).

## Notas de Seguridad y Estado

- **Seguridad**: Por simplicidad en esta fase, las API Rules permiten lectura/creación pública. En una fase posterior se implementará autenticación por roles.
- **Estado**: Fase 1 completada. El repositorio está preparado para añadir las carpetas `web/` (React) y `mobile/` (Flutter) en el futuro.

## Datos de Prueba (Seed)

El servidor carga automáticamente datos de prueba si la base está vacía:
- 4 Productos con precios y vidas útiles variables.
- 6 Productores.
- 3 Puntos de Venta.
- 12 Lotes en diferentes estados (anunciado, recibido, aceptado, etc.).
- Despachos y Pagos de ejemplo.
