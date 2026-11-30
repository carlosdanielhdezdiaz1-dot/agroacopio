import 'dart:async';

import 'package:flutter/foundation.dart';

import '../models/producto.dart';
import '../services/cache_service.dart';
import '../services/connectivity_service.dart';
import '../services/pb_service.dart';

class PreciosProvider extends ChangeNotifier {
  PreciosProvider({required this.cache, required this.connectivity});

  final CacheService cache;
  final ConnectivityService connectivity;

  List<Producto> productos = const [];
  bool loading = false;
  bool isStale = false;
  String? error;
  Future<void> Function()? _unsubscribe;

  Future<void> load() async {
    loading = true;
    error = null;
    notifyListeners();

    if (!connectivity.isOnline.value) {
      _loadCache();
      loading = false;
      notifyListeners();
      return;
    }

    try {
      productos = await PbService.instance.productos();
      await cache.savePrecios(productos);
      isStale = false;
    } catch (exception) {
      _loadCache();
      error = productos.isEmpty ? handleError(exception) : null;
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  void _loadCache() {
    productos = cache.getPrecios();
    isStale = true;
  }

  Future<void> subscribe() async {
    await unsubscribe();
    _unsubscribe = await pb.collection('productos').subscribe(
      '*',
      (_) => unawaited(load()),
    );
  }

  Future<void> unsubscribe() async {
    final cancel = _unsubscribe;
    _unsubscribe = null;
    await cancel?.call();
  }

  void clear() {
    productos = const [];
    loading = false;
    isStale = false;
    error = null;
    notifyListeners();
  }

  @override
  void dispose() {
    unawaited(unsubscribe());
    super.dispose();
  }
}
