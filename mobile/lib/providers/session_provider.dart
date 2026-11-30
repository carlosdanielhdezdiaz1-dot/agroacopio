import 'dart:async';

import 'package:flutter/foundation.dart';

import '../models/productor.dart';
import '../services/auth_local.dart';
import '../services/cache_service.dart';
import '../services/connectivity_service.dart';
import '../services/pb_service.dart';
import 'cuenta_provider.dart';
import 'lotes_provider.dart';
import 'precios_provider.dart';

class SessionProvider extends ChangeNotifier {
  SessionProvider({
    required this.cache,
    required this.connectivity,
    required this.lotesProvider,
    required this.cuentaProvider,
    required this.preciosProvider,
  }) {
    connectivity.isOnline.addListener(_onConnectivityChanged);
  }

  final CacheService cache;
  final ConnectivityService connectivity;
  final LotesProvider lotesProvider;
  final CuentaProvider cuentaProvider;
  final PreciosProvider preciosProvider;

  Productor? productor;
  bool isInitializing = true;
  bool isLoading = false;
  String? error;
  bool get isOnline => connectivity.isOnline.value;
  bool get isStale => !isOnline || lotesProvider.isStale || cuentaProvider.isStale || preciosProvider.isStale;

  Future<void> restoreSession() async {
    final savedCode = await AuthLocal.getCodigo();
    if (savedCode == null || savedCode.trim().isEmpty) {
      isInitializing = false;
      notifyListeners();
      return;
    }

    try {
      if (isOnline) {
        final found = await PbService.instance.productorPorCodigo(savedCode);
        productor = found;
        await cache.saveProductor(found);
      } else {
        productor = cache.getProductor(savedCode);
      }

      if (productor != null) await _activateProductor();
    } catch (exception) {
      if (isOnline && exception is StateError && exception.message == 'Código no encontrado.') {
        await AuthLocal.clear();
        error = exception.message;
        return;
      }
      final cached = cache.getProductor(savedCode);
      if (cached != null) {
        productor = cached;
        await _activateProductor();
      } else {
        await AuthLocal.clear();
        error = handleError(exception);
      }
    } finally {
      isInitializing = false;
      notifyListeners();
    }
  }

  Future<void> login(String codigo) async {
    if (!isOnline) throw StateError('Conéctate a Internet para validar tu código.');
    final normalized = codigo.trim().toUpperCase();
    if (normalized.isEmpty) throw StateError('Escribe tu código de productor.');

    isLoading = true;
    error = null;
    notifyListeners();
    try {
      final found = await PbService.instance.productorPorCodigo(normalized);
      productor = found;
      await AuthLocal.saveCodigo(found.codigo);
      await cache.saveProductor(found);
      await _activateProductor();
    } catch (exception) {
      error = handleError(exception);
      rethrow;
    } finally {
      isLoading = false;
      notifyListeners();
    }
  }

  Future<void> _activateProductor() async {
    final current = productor;
    if (current == null) return;
    isLoading = true;
    notifyListeners();

    await lotesProvider.load(current);
    await Future.wait([
      preciosProvider.load(),
      cuentaProvider.load(current, lotesProvider.lotes),
    ]);

    if (isOnline) {
      try {
        await _subscribeRealtime();
      } catch (_) {
        // La carga con HTTP sigue disponible aunque realtime no conecte.
      }
    }
    isLoading = false;
    notifyListeners();
  }

  Future<void> _subscribeRealtime() async {
    final current = productor;
    if (current == null || !isOnline) return;
    await lotesProvider.subscribe(
      productorId: current.id,
      onChanged: () => cuentaProvider.load(current, lotesProvider.lotes),
    );
    await cuentaProvider.subscribe(
      productorId: current.id,
      onChanged: () => cuentaProvider.refresh(),
    );
    await preciosProvider.subscribe();
  }

  void _onConnectivityChanged() {
    notifyListeners();
    if (productor == null) return;
    unawaited(_handleConnectivityChange());
  }

  Future<void> _handleConnectivityChange() async {
    if (!isOnline) {
      await _unsubscribeRealtime();
      notifyListeners();
      return;
    }
    await _unsubscribeRealtime();
    await _activateProductor();
  }

  Future<void> _unsubscribeRealtime() async {
    await Future.wait([
      lotesProvider.unsubscribe(),
      cuentaProvider.unsubscribe(),
      preciosProvider.unsubscribe(),
    ]);
  }

  Future<void> logout() async {
    await _unsubscribeRealtime();
    await AuthLocal.clear();
    productor = null;
    error = null;
    lotesProvider.clear();
    cuentaProvider.clear();
    preciosProvider.clear();
    notifyListeners();
  }

  @override
  void dispose() {
    connectivity.isOnline.removeListener(_onConnectivityChanged);
    unawaited(_unsubscribeRealtime());
    super.dispose();
  }
}
