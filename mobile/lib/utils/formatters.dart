import 'package:intl/intl.dart';

String formatMoney(num value) => NumberFormat.currency(
      locale: 'es',
      symbol: 'CUP ',
      decimalDigits: 2,
    ).format(value);

String formatKg(num value) => '${NumberFormat.decimalPattern('es').format(value)} kg';

String formatDate(DateTime? value) {
  if (value == null) return '—';
  return DateFormat('d MMM yyyy', 'es').format(value.toLocal());
}

String formatDateTime(DateTime? value) {
  if (value == null) return '—';
  return DateFormat('d MMM yyyy · HH:mm', 'es').format(value.toLocal());
}

int? daysUntil(DateTime? date) {
  if (date == null) return null;
  final today = DateTime.now();
  final start = DateTime(today.year, today.month, today.day);
  final target = DateTime(date.year, date.month, date.day);
  return target.difference(start).inDays;
}
