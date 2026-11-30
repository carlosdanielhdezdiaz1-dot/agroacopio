import 'dart:async';

import 'package:flutter/foundation.dart';

import '../models/lote.dart';
import '../models/pago.dart';
import '../models/productor.dart';
import '../services/cache_service.dart';
import '../services/connectivity_service.dart';
import '../services/pb_service.dart';

class CuentaProvider extends ChangeNotifier {
  CuentaProvider({required this.cache, required this.connectivity});

  final CacheService cache;
  final ConnectivityService connectivity;

  double acreditado = 0;
  double pagado = 0;
  double saldo = 0;
  List<Pago> pagos = const [];
  bool loading = false;
  bool isStale = false;
  String? error;
  Productor? _productor;
  List<Lote> _lotes = const [];
  Future<void> Function()? _unsubscribe;
  Future<void> Function()? _onChanged;

  Future<void> load(Productor productor, List<Lote> lotes) async {
    _productor = productor;
    _lotes = lotes;
    loading = true;
    error = null;
    notifyListeners();

    if (!connectivity.isOnline.value) {
      _loadCache(productor.id);
      loading = false;
      notifyListeners();
      return;
    }

    try {
      pagos = await PbService.instance.pagosProductor(productor.id);
      acreditado = lotes
          .where((lote) => lote.estado == 'aceptado')
          .fold<double>(0, (sum, lote) => sum + lote.valor);
      pagado = pagos.fold<double>(0, (sum, pago) => sum + pago.monto);
      saldo = (acreditado - pagado).clamp(0, double.infinity).toDouble();
      isStale = false;
      error = null;
      await cache.saveCuenta(
        productor.id,
        cache.cuentaToMap(
          acreditado: acreditado,
          pagado: pagado,
          saldo: saldo,
          pagos: pagos,
        ),
      );
    } catch (exception) {
      _loadCache(productor.id);
      error = pagos.isEmpty ? handleError(exception) : null;
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  void _loadCache(String productorId) {
    final data = cache.getCuenta(productorId);
    if (data == null) {
      isStale = true;
      return;
    }
    acreditado = (data['acreditado'] as num?)?.toDouble() ?? 0;
    pagado = (data['pagado'] as num?)?.toDouble() ?? 0;
    saldo = (data['saldo'] as num?)?.toDouble() ?? 0;
    final rawPayments = data['pagos'];
    pagos = rawPayments is List
        ? rawPayments
            .whereType<Map>()
            .map((item) => Pago.fromMap(Map<String, dynamic>.from(item)))
            .toList()
        : const [];
    isStale = true;
  }

  Future<void> subscribe({
    required String productorId,
    required Future<void> Function() onChanged,
  }) async {
    await unsubscribe();
    _onChanged = onChanged;
    _unsubscribe = await pb.collection('pagos').subscribe(
      '*',
      (event) {
        final record = event.record?.toJson();
        if (record == null || _relationId(record['productor']) != productorId) return;
        unawaited(_onChanged?.call());
      },
      filter: 'productor = "$productorId"',
    );
  }

  Future<void> unsubscribe() async {
    final cancel = _unsubscribe;
    _unsubscribe = null;
    _onChanged = null;
    await cancel?.call();
  }

  Future<void> refresh() async {
    final productor = _productor;
    if (productor != null) await load(productor, _lotes);
  }

  void clear() {
    _productor = null;
    _lotes = const [];
    acreditado = 0;
    pagado = 0;
    saldo = 0;
    pagos = const [];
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

String _relationId(dynamic value) {
  if (value is List && value.isNotEmpty) return value.first.toString();
  if (value is Map) return value['id']?.toString() ?? '';
  return value?.toString() ?? '';
}
