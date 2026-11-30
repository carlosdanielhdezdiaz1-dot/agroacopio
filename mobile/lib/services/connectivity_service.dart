import 'dart:async';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/foundation.dart';

class ConnectivityService {
  ConnectivityService({Connectivity? connectivity})
      : _connectivity = connectivity ?? Connectivity();

  final Connectivity _connectivity;
  final ValueNotifier<bool> isOnline = ValueNotifier<bool>(true);
  StreamSubscription<List<ConnectivityResult>>? _subscription;

  Future<void> init() async {
    final current = await _connectivity.checkConnectivity();
    isOnline.value = current.any((result) => result != ConnectivityResult.none);
    _subscription = _connectivity.onConnectivityChanged.listen((results) {
      isOnline.value = results.any((result) => result != ConnectivityResult.none);
    });
  }

  Future<void> dispose() async {
    await _subscription?.cancel();
    isOnline.dispose();
  }
}
