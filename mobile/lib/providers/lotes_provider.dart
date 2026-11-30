import 'dart:async';

import 'package:flutter/foundation.dart';

import '../models/lote.dart';
import '../models/productor.dart';
import '../services/cache_service.dart';
import '../services/connectivity_service.dart';
import '../services/pb_service.dart';

class LotesProvider extends ChangeNotifier {
  LotesProvider({required this.cache, required this.connectivity});

  final CacheService cache;
  final ConnectivityService connectivity;

  List<Lote> lotes = const [];
  bool loading = false;
  bool isStale = false;
  String? error;
  String filtroEstado = 'todos';
  Productor? _productor;
  Future<void> Function()? _onChanged;
  Future<void> Function()? _unsubscribe;

  List<Lote> get lotesFiltrados => filtroEstado == 'todos'
      ? lotes
      : lotes.where((lote) => lote.estado == filtroEstado).toList();

  Future<void> load([Productor? productor]) async {
    if (productor != null) _productor = productor;
    final current = _productor;
    if (current == null) return;

    loading = true;
    error = null;
    notifyListeners();

    if (!connectivity.isOnline.value) {
      _loadCache(current.id);
      loading = false;
      notifyListeners();
      return;
    }

    try {
      lotes = await PbService.instance.lotesProductor(current.id);
      await cache.saveLotes(current.id, lotes);
      isStale = false;
      error = null;
    } catch (exception) {
      _loadCache(current.id);
      error = lotes.isEmpty ? handleError(exception) : null;
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  void _loadCache(String productorId) {
    lotes = cache.getLotes(productorId);
    isStale = true;
  }

  void setFiltroEstado(String estado) {
    filtroEstado = estado;
    notifyListeners();
  }

  Future<Lote> anunciar({
    required String productoId,
    required double cantidad,
    required DateTime fechaPrevista,
    List<String> fotos = const [],
  }) async {
    final productor = _productor;
    if (productor == null) throw StateError('No hay un productor activo.');
    if (!connectivity.isOnline.value) {
      throw StateError('Necesitas conexión para anunciar una entrega.');
    }

    final lote = await PbService.instance.anunciarLote(
      productorId: productor.id,
      productoId: productoId,
      cantidad: cantidad,
      fechaPrevista: fechaPrevista,
      fotos: fotos,
    );
    await load(productor);
    return lote;
  }

  Future<void> cancelar(String loteId) async {
    final productor = _productor;
    if (productor == null) throw StateError('No hay un productor activo.');
    if (!connectivity.isOnline.value) {
      throw StateError('Necesitas conexión para cancelar un anuncio.');
    }
    await PbService.instance.cancelarLote(loteId);
    await load(productor);
  }

  Future<void> subscribe({
    required String productorId,
    required Future<void> Function() onChanged,
  }) async {
    await unsubscribe();
    _onChanged = onChanged;
    _unsubscribe = await pb.collection('lotes').subscribe(
      '*',
      (event) {
        final record = event.record?.toJson();
        if (record == null || relationId(record['productor']) != productorId) return;
        unawaited(_refreshAfterRealtime());
      },
      filter: 'productor = "$productorId"',
      expand: 'producto',
    );
  }

  Future<void> _refreshAfterRealtime() async {
    if (_productor == null || !connectivity.isOnline.value) return;
    await load(_productor);
    await _onChanged?.call();
  }

  Future<void> unsubscribe() async {
    final cancel = _unsubscribe;
    _unsubscribe = null;
    _onChanged = null;
    await cancel?.call();
  }

  void clear() {
    _productor = null;
    lotes = const [];
    filtroEstado = 'todos';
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

String relationId(dynamic value) {
  if (value is List && value.isNotEmpty) return value.first.toString();
  if (value is Map) return value['id']?.toString() ?? '';
  return value?.toString() ?? '';
}
