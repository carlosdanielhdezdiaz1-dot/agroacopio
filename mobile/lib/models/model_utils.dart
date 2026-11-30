Map<String, dynamic> asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return value.map((key, value) => MapEntry('$key', value));
  return <String, dynamic>{};
}

String asString(dynamic value, [String fallback = '']) {
  if (value == null) return fallback;
  return value.toString();
}

double asDouble(dynamic value, [double fallback = 0]) {
  if (value is num) return value.toDouble();
  return double.tryParse('$value') ?? fallback;
}

DateTime? asDate(dynamic value) {
  if (value is DateTime) return value;
  if (value == null || value.toString().isEmpty) return null;
  return DateTime.tryParse(value.toString().replaceFirst(' ', 'T'));
}

String relationId(dynamic value) {
  if (value is List && value.isNotEmpty) return asString(value.first);
  if (value is Map) return asString(value['id']);
  return asString(value);
}

List<String> asStringList(dynamic value) {
  if (value is String && value.isNotEmpty) return [value];
  if (value is Iterable) return value.map((item) => asString(item)).where((item) => item.isNotEmpty).toList();
  return const [];
}
