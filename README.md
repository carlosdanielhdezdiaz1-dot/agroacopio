# AgroAcopio — Backend y panel web

Plataforma del centro de acopio AgroAcopio. El repositorio contiene el backend PocketBase (Fase 1) y el panel web React para el personal del centro (Fase 2). La aplicación Flutter para productores corresponde a una fase posterior.

## Estructura

```
backend/
├── pocketbase(.exe)      # binario oficial (no versionado; ver descarga)
├── pb_hooks/main.pb.js   # toda la lógica de negocio (JS hooks)
├── pb_migrations/*.js    # colecciones + seed de prueba
├── pb_data/              # INCLUIDO en git, con datos seed cargados
└── .gitignore
```

## Descargar el binario

Versión estable usada: **PocketBase 0.40.6**.

- Linux amd64: `curl -L -o pb.zip https://github.com/pocketbase/pocketbase/releases/download/v0.40.6/pocketbase_0.40.6_linux_amd64.zip && unzip pb.zip -d backend/`
- Windows: descargar `pocketbase_0.40.6_windows_amd64.zip` y dejar `pocketbase.exe` en `backend/`.
- macOS: `pocketbase_0.40.6_darwin_arm64.zip` (Apple Silicon) o `darwin_amd64.zip`.
- Listado completo: https://github.com/pocketbase/pocketbase/releases

Dar permisos de ejecución en Linux/macOS: `chmod +x backend/pocketbase`.

El binario **no se versiona**; descárgalo una vez por máquina.

## Arrancar el servidor

Desde la raíz del repositorio:

```bash
./backend/pocketbase serve \
  --dir=./backend/pb_data \
  --hooksDir=./backend/pb_hooks \
  --migrationsDir=./backend/pb_migrations
```

En Windows:

```powershell
.\backend\pocketbase.exe serve --dir=.\backend\pb_data --hooksDir=.\backend\pb_hooks --migrationsDir=.\backend\pb_migrations
```

Las migraciones se aplican automáticamente al arrancar. El seed se ejecuta una sola vez: si `productos` está vacío, la migración `1701264001_seed_data.js` inserta todos los datos de prueba (fechas relativas a `new Date()`).

`pb_data/` se incluye en el repositorio con el seed ya cargado, así que el servidor arranca con datos sin pasos extra. Para regenearlo desde cero: borrar `backend/pb_data/*` y volver a ejecutar `serve`.

## Panel de administración

- URL: `http://127.0.0.1:8090/_/`
- Al primer arranque, PocketBase muestra un asistente para crear el **superusuario** (email + contraseña de al menos 8 caracteres). Alternativamente:
  `./backend/pocketbase superuser upsert admin@agroacopio.local <password> --dir=./backend/pb_data`

Estas credenciales son **solo para debug del panel**; la app no las utiliza.

## Panel web (Fase 2)

Requisitos: Node.js 22 o compatible y npm.

Con PocketBase arrancado en `http://127.0.0.1:8090`, abre otra terminal:

```bash
cd web
npm install
npm run dev
```

Abre `http://localhost:5173`. El panel usa `http://127.0.0.1:8090` por defecto. Para cambiar el servidor, define `VITE_PB_URL` en `web/.env.local`, por ejemplo:

```env
VITE_PB_URL=http://127.0.0.1:8090
```

Para validar o generar la versión de producción:

```bash
cd web
npm run build
npm run preview
```

El panel incluye resumen operativo, lotes y transiciones de estado, historial, inventario FIFO, despachos, cuentas y pagos de productores, y mantenimiento de productos y puntos de venta. Las vistas se actualizan mediante suscripciones realtime de PocketBase.

Estructura principal del frontend:

```
web/
├── src/api/          # consultas y operaciones PocketBase
├── src/components/   # layout, UI compartida y componentes de dominio
├── src/hooks/        # carga de datos, debounce y realtime
├── src/lib/          # cliente PocketBase, formatos y constantes
└── src/pages/        # páginas del panel
```

## Fase 3 — App móvil (Flutter)

Versión usada: **Flutter 3.44.9 · Dart 3.12.2**. Requisitos: Flutter estable, Android SDK, Java 17 y un emulador Android o dispositivo físico.

```bash
cd mobile
flutter pub get
flutter run --dart-define=PB_URL=http://10.0.2.2:8090
```

`10.0.2.2` permite que el emulador Android alcance el host donde se ejecuta PocketBase. En un teléfono físico, usa la IP LAN del equipo que ejecuta el backend y asegúrate de que ambos estén en la misma red:

```bash
flutter run --dart-define=PB_URL=http://192.168.x.x:8090
```

La URL también puede cambiarse al compilar. El APK release se genera con:

```bash
flutter build apk --release --dart-define=PB_URL=http://10.0.2.2:8090
```

Salida: `mobile/build/app/outputs/flutter-apk/app-release.apk`. El workflow `.github/workflows/mobile-android.yml` ejecuta `flutter analyze`, `flutter test` y crea este APK; el resultado queda disponible como artefacto de GitHub Actions. Se puede definir la variable de repositorio `PB_URL` para personalizar el valor usado por el workflow.

El `applicationId` Android es **`com.agroacopio.mobile`**. La aplicación permite entrar con el código de productor, consultar y filtrar lotes, ver el historial y los resultados de control, anunciar entregas con hasta tres fotos, cancelar anuncios, revisar la cuenta y consultar precios y factores de calidad. La última información de lotes, cuenta y precios se conserva localmente para consulta sin conexión; los cambios requieren conexión.

Estructura principal de `mobile/lib/`:

```
lib/
├── main.dart, config.dart, theme.dart
├── models/       # productor, producto, lote, evento, pago y despacho
├── services/     # PocketBase, código local, Hive y conectividad
├── providers/    # sesión, lotes, cuenta y precios
├── screens/      # login, navegación, lotes, detalle, anuncio, cuenta y precios
└── widgets/      # estado, offline, timeline, métricas y estados vacíos
```

`usesCleartextTraffic="true"` está habilitado únicamente para desarrollo/prueba con HTTP local. En producción, configura HTTPS y desactiva el tráfico sin cifrar. La API no tiene autenticación: el código de productor es una barrera mínima; para producción hacen falta autenticación y roles.

## Endpoints principales

Base: `http://127.0.0.1:8090/api/collections/<colección>/records`

| Método | Endpoint | Uso |
|---|---|---|
| GET | `/api/collections/productos/records` | Catálogo de productos |
| GET | `/api/collections/productores/records` | Productores |
| GET | `/api/collections/puntos_venta/records` | Puntos de venta |
| POST | `/api/collections/lotes/records` | Anunciar lote (el hook genera `LOTE-0001`) |
| PATCH | `/api/collections/lotes/records/:id` | Transiciones de estado |
| GET | `/api/collections/eventos/records` | Historial (solo lectura) |
| POST | `/api/collections/despachos/records` | Despacho con control FIFO y vencimiento |
| POST | `/api/collections/pagos/records` | Pago validado contra saldo |

Ejemplo de transición completa: `anunciado → recibido` (enviar `peso_bruto`, `peso_recipiente`), `recibido → en_control`, `en_control → aceptado` (enviar `calidad`) o `en_control → rechazado` (enviar `motivo_rechazo`). Los importes, pesos y calidad quedan congelados después.

## Garantías implementadas

- Códigos secuenciales `PROD-0001` / `LOTE-0001`, rechazando códigos enviados por el cliente.
- Máquina de estados y campos congelados; el hook genera `eventos` en cada cambio de estado.
- Stock por lote, control FIFO entre lotes del mismo producto y rechazo de lotes vencidos.
- Pagos limitados al saldo `Σ(peso_neto × precio_kilo de lotes aceptados) − Σ(pagos)`.
- Borrado prohibido en lotes/despachos/pagos/eventos y restringido en catálogos con registros asociados.
- API Rules: `eventos` solo lectura; `pagos` y `despachos` sin update/delete.

## Limitación de seguridad

No hay autenticación en la API: **cualquier persona con la URL y un código puede leer o escribir** (incluyendo cambiar estados, despachar y pagar). Las reglas y hooks validan la lógica de negocio, pero no identifican al usuario. La solución real para producción es Auth con roles (productor / acopio / punto de venta / admin) y reglas por rol.

## Estado del repo

**Fases 1, 2 y 3 completadas:** backend en `backend/`, panel web en `web/` y app Android en `mobile/`.

Datos seed incluidos: 4 productos, 6 productores, 3 puntos de venta, 12 lotes (6 estados y 3 calidades, con un lote vencido y otro con despacho parcial), despachos a 3 puntos de venta, pagos con saldo 0 y saldo pendiente, y eventos coherentes.

## Verificación de la fase

Con el servidor arrancado, las siguientes llamadas deben devolver `400` con mensaje descriptivo (el hook las rechaza aunque se llame directo a la REST API):

- `POST /api/collections/lotes/records` con `codigo` en el body → "El código se genera automáticamente."
- `PATCH /api/collections/lotes/records/:id` de `anunciado` a `aceptado` → "Transición no permitida".
- `POST /api/collections/despachos/records` con `cantidad` mayor al stock → "Cantidad insuficiente".
- `POST /api/collections/pagos/records` con `monto` mayor al saldo → "El monto excede el saldo pendiente".
