import 'package:shared_preferences/shared_preferences.dart';

import '../config.dart';

class AuthLocal {
  const AuthLocal._();

  static Future<void> saveCodigo(String codigo) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(productorCodigoKey, codigo);
  }

  static Future<String?> getCodigo() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(productorCodigoKey);
  }

  static Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(productorCodigoKey);
  }
}
