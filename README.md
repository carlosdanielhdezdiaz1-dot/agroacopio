# AgroAcopio — Guía del proyecto

AgroAcopio ayuda a un centro de acopio a registrar cosechas, revisarlas, controlar existencias, organizar pagos y consultar el avance de cada entrega. Esta guía está escrita para que una persona no técnica pueda entender qué hace el sistema y ponerlo en marcha paso a paso.

## Estructura

```
AgroAcopio/
├── backend/   # servidor central y datos de prueba
├── web/       # panel del personal del centro
└── mobile/    # app Android para productores
```

## ¿Qué es AgroAcopio?

El proyecto tiene tres piezas. Todas consultan el mismo servidor; la app móvil y el panel web **no se conectan directamente entre sí**.

```text
┌─────────────────────┐        ┌────────────────────────┐        ┌─────────────────────┐
│ App Android         │  ───▶  │ PocketBase             │  ◀───  │ Panel web           │
│ Productor           │        │ Guarda y valida datos  │        │ Personal del centro │
└─────────────────────┘        └────────────────────────┘        └─────────────────────┘
          │                               │                                │
          └──── consulta y anuncia ───────┴──── recibe cambios ────────────┘
```

- **App Android (`mobile/`)**: el productor entra con su código, anuncia lo que llevará, revisa el estado de sus lotes y consulta su cuenta y los precios.
- **Panel web (`web/`)**: el personal registra productores, recibe y clasifica lotes, administra inventario, despachos y pagos.
- **Servidor (`backend/`)**: guarda la información y valida reglas como las etapas del lote, el stock y el vencimiento.

| Quién | Puede hacer | No puede hacer desde esa pieza |
|---|---|---|
| Productor (Android) | Consultar sus lotes, anunciar una entrega, cancelar un anuncio propio que siga anunciado, ver su cuenta y precios. | Aceptar o rechazar lotes, cambiar pesos, registrar pagos o editar catálogos. |
| Personal del centro (web) | Registrar productores, pesar y revisar lotes, aceptarlos o rechazarlos, despachar, registrar pagos y mantener catálogos. | La app web no reemplaza al servidor ni evita las reglas que este valida. |
| PocketBase (servidor) | Guardar registros, generar códigos, validar reglas y escribir el historial. | No identifica personas porque esta fase no tiene contraseñas ni roles. |

La app no envía notificaciones push, mensajes ni correos. Para ver novedades, el productor abre la app; con Internet, los cambios se actualizan en vivo.

### El recorrido de una entrega

```text
ANUNCIADO ──▶ RECIBIDO ──▶ EN CONTROL ──▶ ACEPTADO ──▶ Se despacha desde el almacén
    │                             │
    ▼                             ▼
CANCELADO                      RECHAZADO
```

El productor puede cancelar un lote **solo mientras está anunciado**. El centro registra el pesaje y decide si lo acepta o lo rechaza. Cada cambio queda en el historial.

### Palabras sencillas

| Palabra | Qué significa |
|---|---|
| Lote | Una entrega concreta de un solo producto. Cada lote tiene un código, por ejemplo `LOTE-0001`. |
| Peso bruto | Todo lo que se pesa, incluido el recipiente. |
| Peso del recipiente | El peso de cajas, sacos o jabas. |
| Peso neto | Lo que pesa la cosecha: peso bruto menos recipiente. |
| Calidad A, B o C | Clasificación del centro. A paga el 100% del precio base; B, el 70%; C, el 40%. |
| Saldo pendiente | Lo que el centro todavía debe al productor según los lotes aceptados y los pagos anotados. |
| FIFO | “Primero vence, primero sale”: se despachan antes los lotes que vencerán primero. |
| Tiempo real | Si el centro cambia el estado de un lote con Internet, el teléfono puede reflejarlo sin que el productor cierre la app ni pulse actualizar. |
| Caché | Una copia guardada en el teléfono para poder consultar los últimos datos aunque se corte Internet. Puede quedar desactualizada. |

## Fase 3 — App Android para productores

### Guía rápida para usarla

Al abrir la app, el productor escribe su código (por ejemplo, `PROD-0001`). No hay contraseña. El código se guarda en el teléfono para no tener que escribirlo cada vez.

La barra inferior tiene cuatro pestañas:

1. **Lotes**: muestra las entregas, su producto, cantidad, fecha prevista y estado. Los filtros permiten ver solo una etapa. Al tocar un lote se abre su detalle, línea de tiempo y fotos.
2. **Anunciar**: permite elegir producto, indicar kilos aproximados, escoger fecha prevista y adjuntar hasta tres fotos. Al guardar, el servidor genera el código del lote.
3. **Cuenta**: muestra lo acreditado por lotes aceptados, lo ya pagado, el saldo pendiente y el historial de pagos. La app solo consulta la cuenta; los pagos los registra el personal desde el panel web.
4. **Precios**: muestra el precio vigente por producto, su vida útil y el precio estimado para cada calidad.

En el detalle, si el lote fue **aceptado**, se muestran el peso neto, la calidad, el precio por kilo, el valor calculado, el vencimiento y la existencia restante. Si fue **rechazado**, aparece el motivo. Si sigue anunciado, aparece la opción de cancelarlo.

### Qué ocurre después de pulsar «Anunciar»

```text
1. El productor completa el formulario en el teléfono.
2. PocketBase comprueba los datos y crea un código, por ejemplo LOTE-0013.
3. El lote aparece en “Mis entregas”. El personal lo ve en el panel web.
4. El centro recibe, pesa y clasifica el lote desde el panel web.
5. El servidor guarda cada cambio y la app lo muestra sin tener que cerrar sesión.
```

### Información cuando no hay Internet

La franja amarilla **“Sin conexión — datos pueden estar desactualizados”** avisa que el teléfono no tiene conexión. La app puede mostrar la última copia guardada de lotes, cuenta y precios. Anunciar y cancelar requieren conexión, así que los botones se desactivan hasta que vuelva Internet. Al reconectar, la app vuelve a consultar el servidor y retoma las actualizaciones en vivo.

### Códigos para probar la app

Los datos de prueba traen estos productores. El código se escribe en la pantalla **Entrar**; no hay que crear una contraseña:

| Código | Nombre | Qué se puede mostrar |
|---|---|---|
| `PROD-0001` | Juan Perez | Un anuncio, un lote cancelado y un lote aceptado. |
| `PROD-0002` | Maria Lopez | Un lote recibido, lotes aceptados y un pago parcial. |
| `PROD-0003` | Carlos Ruiz | Un lote en control y lotes de calidad B y C. |
| `PROD-0004` | Ana Garcia | Lotes aceptados y cuenta con pago total. |
| `PROD-0005` | Luis Sosa | Un lote rechazado con motivo. |
| `PROD-0006` | Productor sin lotes | Cuenta sin entregas registradas. |

### Guion sencillo para explicar la app

> “Entro con el código que me dio el centro. En **Lotes** veo mis entregas y en qué etapa están. Si todavía no he llevado una cosecha, voy a **Anunciar**, elijo el producto, indico los kilos y la fecha, y puedo agregar fotos. Cuando el centro pesa y revisa el lote, el cambio aparece en el teléfono junto con su historial. En **Cuenta** veo cuánto se me acreditó, cuánto se pagó y cuánto queda pendiente. En **Precios** consulto el precio base y cuánto representa cada calidad. Si pierdo Internet puedo revisar los últimos datos guardados, pero no enviar cambios.”

## Iniciar todo desde cero

Necesitas tres cosas instaladas:

1. **PocketBase 0.40.6** (el binario se descarga en el primer uso y se deja en `backend/`; no se versiona).
2. **Node.js 22 o compatible** para el panel web.
3. **Flutter 3.44.9, Dart 3.12.2, Java 17 y Android SDK** para la app.

Comprueba que Flutter y Java estén disponibles:

```bash
flutter --version
dart --version
java -version
flutter doctor -v
```

Si `flutter doctor -v` avisa que faltan licencias de Android, ejecuta `flutter doctor --android-licenses` y acepta las licencias solicitadas.

En Android Studio, abre **SDK Manager** y asegúrate de tener instalado **Android 14 / API 34**. En **SDK Tools**, instala también Android SDK Command-line Tools y NDK `28.2.13676358`. El workflow de GitHub instala estos componentes automáticamente.

El binario de PocketBase no se guarda en Git. En Linux amd64, si no existe `backend/pocketbase`, descárgalo así:

```bash
cd backend
curl -L -o pocketbase.zip https://github.com/pocketbase/pocketbase/releases/download/v0.40.6/pocketbase_0.40.6_linux_amd64.zip
unzip pocketbase.zip
chmod +x pocketbase
rm pocketbase.zip
cd ..
```

En Windows, descarga el ZIP de PocketBase 0.40.6 para Windows y extrae `pocketbase.exe` dentro de `backend/`.

### Paso 1: arrancar el servidor de datos

Abre una terminal en la carpeta principal del repositorio y ejecuta:

```bash
./backend/pocketbase serve \
  --dir=./backend/pb_data \
  --hooksDir=./backend/pb_hooks \
  --migrationsDir=./backend/pb_migrations
```

En PowerShell, el mismo comando se escribe así:

```powershell
& .\backend\pocketbase.exe serve --dir=./backend/pb_data --hooksDir=./backend/pb_hooks --migrationsDir=./backend/pb_migrations
```

Déjala abierta. El servidor escucha en el puerto `8090`. Para comprobar que está activo, abre otra terminal y ejecuta:

```bash
curl http://127.0.0.1:8090/api/health
```

Debe responder con un mensaje indicando que la API está saludable. Si aparece “connection refused”, revisa que la primera terminal siga abierta.

En PowerShell puedes comprobarlo con:

```powershell
Invoke-RestMethod http://127.0.0.1:8090/api/health
```

El repositorio trae datos de prueba: cuatro productos, seis productores (incluido `PROD-0001`), puntos de venta, lotes en distintas etapas, pagos e historial. PocketBase aplica sus migraciones al arrancar.

### Paso 2: arrancar el panel web (opcional para usar la app móvil)

Abre otra terminal en la carpeta principal:

```bash
cd web
npm install
npm run dev
```

Abre la dirección que Vite muestra; normalmente `http://localhost:5173`. Si ese puerto ya está ocupado, Vite elige otro y lo indica en la terminal. Para cerrar el panel, vuelve a esa terminal y pulsa `Ctrl+C`.

### Paso 3: abrir un emulador Android

1. Abre Android Studio.
2. En la pantalla inicial, entra en **Device Manager**.
3. Pulsa el botón de encendido del emulador que quieras usar.
4. Espera a que aparezca la pantalla principal de Android.

También puedes comprobar los dispositivos detectados desde una terminal:

```bash
flutter devices
```

Si prefieres arrancarlo por terminal, primero consulta la lista y luego lanza el ID que aparece en tu equipo:

```bash
flutter emulators
flutter emulators --launch <ID_DEL_EMULADOR>
flutter devices
```

Sustituye `<ID_DEL_EMULADOR>` por el identificador que imprimió `flutter emulators`; no escribas los signos `<` y `>`.

### Paso 4: ejecutar la app en el emulador

Abre una tercera terminal en la carpeta principal y ejecuta, línea por línea:

```bash
cd mobile
flutter pub get
flutter run --dart-define=PB_URL=http://10.0.2.2:8090
```

`flutter pub get` descarga las librerías que usa la app. `flutter run` la instala y la abre en el emulador. La dirección especial `10.0.2.2` significa “el ordenador que ejecuta el emulador”; **no la cambies por `localhost`**.

En la pantalla de entrada escribe:

```text
PROD-0001
```

Es un productor incluido en los datos de prueba. También puedes probar `PROD-0002`, `PROD-0003`, hasta `PROD-0006`.

Para cerrar la app de desarrollo, pulsa `q` en la terminal de `flutter run`. Para detener el servidor, pulsa `Ctrl+C` en la terminal de PocketBase.

### Ejecutar en un teléfono físico

El teléfono y el ordenador deben estar conectados a la **misma red Wi-Fi**. El teléfono no puede usar `10.0.2.2`; necesita la dirección de red local del ordenador.

1. Averigua la IP local del ordenador:
   - Linux: ejecuta `hostname -I` y usa la dirección que suele comenzar con `192.168.` o `10.`.
   - macOS: ejecuta `ipconfig getifaddr en0`.
   - Windows: ejecuta `ipconfig` y busca **Dirección IPv4**.
2. En la terminal de PocketBase, detén el servidor con `Ctrl+C`.
3. Desde la carpeta principal, vuelve a arrancarlo para que el teléfono pueda verlo:

```bash
./backend/pocketbase serve \
  --http=0.0.0.0:8090 \
  --dir=./backend/pb_data \
  --hooksDir=./backend/pb_hooks \
  --migrationsDir=./backend/pb_migrations
```

4. Cambia `192.168.x.x` por la IP real del ordenador y ejecuta desde la carpeta principal:

```bash
cd mobile
flutter pub get
flutter run --dart-define=PB_URL=http://192.168.x.x:8090
```

Si no conecta, permite el puerto `8090` en el firewall del ordenador y comprueba que ambos dispositivos siguen en la misma red.

### Paso 5: preparar un APK de prueba desde tu ordenador

Un APK es el archivo que Android instala en el teléfono. Desde la carpeta principal del repositorio:

```bash
cd mobile
flutter clean
flutter pub get
flutter analyze
flutter test
flutter build apk --release --dart-define=PB_URL=http://10.0.2.2:8090
```

El archivo queda en:

```text
mobile/build/app/outputs/flutter-apk/app-release.apk
```

Para un teléfono físico, cambia `10.0.2.2` por la IP LAN del ordenador, por ejemplo `http://192.168.1.25:8090`. El APK de este proyecto se firma con una clave de prueba de Flutter; sirve para demostración e instalación manual, pero antes de publicarlo en una tienda se debe configurar una clave de firma propia.

### Paso 6: compilar y descargar el APK desde GitHub

El archivo `.github/workflows/mobile-android.yml` automatiza la comprobación y compilación. Se ejecuta cuando se suben cambios de `mobile/` a `main`, cuando se abre una solicitud de cambios que modifica `mobile/`, o manualmente:

1. Abre el repositorio en GitHub.
2. Entra en la pestaña **Actions**.
3. Selecciona **Android APK** en la lista de workflows.
4. Pulsa **Run workflow** y elige la rama `main`.
5. Espera a que termine el trabajo **build** con una marca verde.
6. Abre esa ejecución y, al final de la página, descarga el artefacto **`agroacopio-mobile-release`**.
7. Descomprime el archivo descargado; dentro estará `app-release.apk`.

Para instalar el APK por USB, activa **Opciones de desarrollador** y **Depuración USB** en el teléfono, conéctalo al ordenador y ejecuta desde la carpeta principal:

```bash
adb devices
adb install -r mobile/build/app/outputs/flutter-apk/app-release.apk
```

Si descargaste el artefacto desde GitHub, cambia la ruta por la ubicación donde descomprimiste `app-release.apk`. También puedes copiar el archivo al teléfono y tocarlo para instalarlo, aceptando la instalación cuando Android lo pregunte.

El workflow ejecuta `flutter pub get`, `flutter analyze`, `flutter test` y `flutter build apk --release`. Si el APK se va a probar en un teléfono físico, configura en GitHub la variable de repositorio **`PB_URL`** con la IP LAN del servidor, por ejemplo `http://192.168.1.25:8090`. Sin esa variable, usa el valor por defecto de emulador `http://10.0.2.2:8090`.

### Si algo no funciona

| Lo que ves | Qué revisar |
|---|---|
| `connection refused` al abrir `/api/health` | La terminal de PocketBase debe seguir abierta. Comprueba primero `curl http://127.0.0.1:8090/api/health`. |
| La app no conecta desde el emulador | Usa `10.0.2.2`, no `localhost` ni `127.0.0.1`. Confirma que PocketBase funciona en el ordenador. |
| La app no conecta desde el teléfono | Usa la IP LAN del ordenador, arranca PocketBase con `--http=0.0.0.0:8090`, conecta ambos a la misma Wi-Fi y permite el puerto 8090 en el firewall. |
| “Código no encontrado” | Prueba exactamente `PROD-0001`. También existen `PROD-0002` a `PROD-0006` en los datos de prueba. |
| Aparece el aviso amarillo | El teléfono no tiene conexión con Internet. Puedes consultar la última copia guardada; para anunciar o cancelar hay que reconectar. |
| GitHub Actions queda en rojo | Abre la ejecución fallida, selecciona el paso con una X y lee su último mensaje. Primero revisa **Install Android platforms and NDK**, **Analyze** y **Build release APK**. |

Si `flutter devices` no muestra un teléfono, desbloquéalo y acepta el diálogo **¿Permitir depuración USB?**. Para un emulador, enciéndelo desde Android Studio antes de ejecutar `flutter run`.

## Panel de administración

- URL: `http://127.0.0.1:8090/_/`
- Al primer arranque, PocketBase muestra un asistente para crear el **superusuario** (email + contraseña de al menos 8 caracteres). Alternativamente:
  `./backend/pocketbase superuser upsert admin@agroacopio.local <password> --dir=./backend/pb_data`

Estas credenciales son **solo para debug del panel**; la app no las utiliza.

## Panel web: configuración y versión de producción

El **Paso 2** anterior inicia el panel para desarrollo. En producción, el panel usa PocketBase en `http://127.0.0.1:8090` por defecto. Para usar otro servidor, crea `web/.env.local` con este contenido:

```env
VITE_PB_URL=http://127.0.0.1:8090
```

Para generar y probar la versión de producción:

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

## Cómo está organizada la app móvil

No hace falta conocer estos nombres para usar la app. Esta lista sirve si alguien técnico necesita encontrar una parte concreta:

```
lib/
├── main.dart                 # arranca la app y conecta sus piezas
├── config.dart               # dirección de PocketBase
├── theme.dart                # colores y estilo Material 3
├── models/                   # cómo representar lotes, productos y pagos
├── services/                 # Internet, PocketBase y guardado local
├── providers/                # datos que comparten varias pantallas
├── screens/                  # las pantallas que ve el productor
└── widgets/                  # piezas visuales reutilizables
```

La app usa el `applicationId` Android **`com.agroacopio.mobile`**, `compileSdk 34`, `targetSdk 34` y `minSdk 23`. La dirección predeterminada de PocketBase está en `mobile/lib/config.dart` y se puede reemplazar con `--dart-define=PB_URL=...`.

El permiso `usesCleartextTraffic="true"` permite el HTTP local durante desarrollo y pruebas. En producción, el servidor debe usar HTTPS. La API no tiene autenticación: el código de productor es una barrera mínima; una versión pública necesita autenticación y permisos por rol.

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
