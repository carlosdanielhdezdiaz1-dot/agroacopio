import 'dart:async';

import 'package:flutter/material.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:provider/provider.dart';

import 'providers/cuenta_provider.dart';
import 'providers/lotes_provider.dart';
import 'providers/precios_provider.dart';
import 'providers/session_provider.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'services/cache_service.dart';
import 'services/connectivity_service.dart';
import 'theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await CacheService.init();
  await initializeDateFormatting('es');
  final cache = CacheService();
  final connectivity = ConnectivityService();
  await connectivity.init();
  runApp(AgroAcopioApp(cache: cache, connectivity: connectivity));
}

class AgroAcopioApp extends StatelessWidget {
  const AgroAcopioApp({super.key, required this.cache, required this.connectivity});

  final CacheService cache;
  final ConnectivityService connectivity;

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<CacheService>.value(value: cache),
        Provider<ConnectivityService>.value(value: connectivity),
        ChangeNotifierProvider(
          create: (_) => LotesProvider(cache: cache, connectivity: connectivity),
        ),
        ChangeNotifierProvider(
          create: (_) => CuentaProvider(cache: cache, connectivity: connectivity),
        ),
        ChangeNotifierProvider(
          create: (_) => PreciosProvider(cache: cache, connectivity: connectivity),
        ),
        ChangeNotifierProvider(
          create: (context) {
            final session = SessionProvider(
              cache: cache,
              connectivity: connectivity,
              lotesProvider: context.read<LotesProvider>(),
              cuentaProvider: context.read<CuentaProvider>(),
              preciosProvider: context.read<PreciosProvider>(),
            );
            unawaited(session.restoreSession());
            return session;
          },
        ),
      ],
      child: MaterialApp(
        title: 'AgroAcopio',
        debugShowCheckedModeBanner: false,
        theme: buildAppTheme(),
        home: const _AppGate(),
      ),
    );
  }
}

class _AppGate extends StatelessWidget {
  const _AppGate();

  @override
  Widget build(BuildContext context) {
    return Consumer<SessionProvider>(
      builder: (context, session, _) {
        if (session.isInitializing) return const _SplashScreen();
        if (session.productor != null) return const HomeScreen();
        return const LoginScreen();
      },
    );
  }
}

class _SplashScreen extends StatelessWidget {
  const _SplashScreen();

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(color: colors.primaryContainer, borderRadius: BorderRadius.circular(24)),
              child: Icon(Icons.eco_rounded, size: 38, color: colors.primary),
            ),
            const SizedBox(height: 18),
            Text('AgroAcopio', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
            const SizedBox(height: 18),
            const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2.5)),
          ],
        ),
      ),
    );
  }
}
