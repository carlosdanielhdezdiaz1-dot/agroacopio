import 'dart:io';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';

import '../models/producto.dart';
import '../providers/lotes_provider.dart';
import '../providers/precios_provider.dart';
import '../providers/session_provider.dart';
import '../services/pb_service.dart';
import '../utils/formatters.dart';
import '../widgets/empty_state.dart';

class AnunciarScreen extends StatefulWidget {
  const AnunciarScreen({super.key, required this.onCreated});

  final VoidCallback onCreated;

  @override
  State<AnunciarScreen> createState() => _AnunciarScreenState();
}

class _AnunciarScreenState extends State<AnunciarScreen> {
  final _formKey = GlobalKey<FormState>();
  final _cantidadController = TextEditingController();
  final _picker = ImagePicker();
  String? _productoId;
  DateTime? _fechaPrevista;
  List<XFile> _fotos = const [];
  bool _submitting = false;

  @override
  void dispose() {
    _cantidadController.dispose();
    super.dispose();
  }

  Future<void> _selectDate() async {
    final now = DateUtils.dateOnly(DateTime.now());
    final selected = await showDatePicker(
      context: context,
      initialDate: _fechaPrevista ?? now,
      firstDate: now,
      lastDate: DateTime(now.year + 2),
      helpText: 'Fecha prevista de llegada',
      confirmText: 'Seleccionar',
      cancelText: 'Cancelar',
    );
    if (selected != null && mounted) setState(() => _fechaPrevista = selected);
  }

  Future<void> _selectPhotos() async {
    try {
      final selected = await _picker.pickMultiImage(imageQuality: 82);
      if (!mounted || selected.isEmpty) return;
      setState(() => _fotos = selected.take(3).toList());
      if (selected.length > 3) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Puedes adjuntar hasta 3 fotos.')));
      }
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(handleError(error))));
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final session = context.read<SessionProvider>();
    if (!session.isOnline) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Conéctate a Internet para anunciar una entrega.')));
      return;
    }
    final fecha = _fechaPrevista;
    if (fecha == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Selecciona la fecha prevista.')));
      return;
    }
    final productoId = _productoId;
    if (productoId == null) return;

    setState(() => _submitting = true);
    try {
      final lote = await context.read<LotesProvider>().anunciar(
            productoId: productoId,
            cantidad: double.parse(_cantidadController.text.trim().replaceAll(',', '.')),
            fechaPrevista: fecha,
            fotos: _fotos.map((photo) => photo.path).toList(),
          );
      if (!mounted) return;
      _cantidadController.clear();
      setState(() {
        _productoId = null;
        _fechaPrevista = null;
        _fotos = const [];
      });
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Entrega anunciada. Código ${lote.codigo}.')));
      widget.onCreated();
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(handleError(error))));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final online = context.watch<SessionProvider>().isOnline;
    return Consumer<PreciosProvider>(
      builder: (context, precios, _) => ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          Text('Anunciar entrega', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          Text('Avísale al centro qué producto llevarás y cuándo llegará.', style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant)),
          const SizedBox(height: 18),
          if (precios.loading && precios.productos.isEmpty)
            const Padding(padding: EdgeInsets.all(32), child: Center(child: CircularProgressIndicator()))
          else if (precios.error != null && precios.productos.isEmpty)
            EmptyState(
              icon: Icons.cloud_off_outlined,
              title: 'No se pudo cargar el catálogo',
              message: precios.error!,
              action: OutlinedButton.icon(
                onPressed: precios.load,
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('Reintentar'),
              ),
            )
          else if (precios.productos.isEmpty)
            const EmptyState(
              icon: Icons.sell_outlined,
              title: 'No hay productos disponibles',
              message: 'El centro aún no ha publicado productos en el catálogo.',
            )
          else
            Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Detalles de la entrega', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                          const SizedBox(height: 16),
                          DropdownButtonFormField<String>(
                            key: ValueKey(_productoId),
                            initialValue: _productoId,
                            isExpanded: true,
                            decoration: const InputDecoration(labelText: 'Producto', prefixIcon: Icon(Icons.eco_outlined)),
                            hint: const Text('Selecciona un producto'),
                            items: precios.productos.map(_productoOption).toList(),
                            onChanged: online ? (value) => setState(() => _productoId = value) : null,
                            validator: (value) => value == null ? 'Selecciona un producto.' : null,
                          ),
                          const SizedBox(height: 14),
                          TextFormField(
                            controller: _cantidadController,
                            keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            decoration: const InputDecoration(
                              labelText: 'Cantidad estimada (kg)',
                              hintText: 'Ej. 25',
                              prefixIcon: Icon(Icons.scale_outlined),
                            ),
                            validator: (value) {
                              final amount = double.tryParse((value ?? '').trim().replaceAll(',', '.'));
                              if (amount == null || amount <= 0) return 'Indica una cantidad mayor que 0.';
                              return null;
                            },
                          ),
                          const SizedBox(height: 14),
                          InkWell(
                            borderRadius: BorderRadius.circular(12),
                            onTap: online ? _selectDate : null,
                            child: InputDecorator(
                              decoration: InputDecoration(
                                labelText: 'Fecha prevista',
                                prefixIcon: const Icon(Icons.calendar_month_outlined),
                                errorText: _fechaPrevista == null && _submitting ? 'Selecciona la fecha prevista.' : null,
                              ),
                              child: Text(_fechaPrevista == null ? 'Selecciona una fecha' : formatDate(_fechaPrevista)),
                            ),
                          ),
                          const SizedBox(height: 18),
                          Row(
                            children: [
                              Expanded(child: Text('Fotos del lote', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
                              Text('${_fotos.length}/3', style: Theme.of(context).textTheme.labelMedium?.copyWith(color: Colors.blueGrey)),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text('Opcional. Añade hasta tres imágenes para mostrar el estado de la cosecha.', style: Theme.of(context).textTheme.bodySmall?.copyWith(color: Colors.blueGrey)),
                          const SizedBox(height: 10),
                          Wrap(
                            spacing: 9,
                            runSpacing: 9,
                            children: [
                              for (final photo in _fotos)
                                Stack(
                                  children: [
                                    ClipRRect(
                                      borderRadius: BorderRadius.circular(12),
                                      child: Image.file(File(photo.path), width: 82, height: 82, fit: BoxFit.cover),
                                    ),
                                    Positioned(
                                      top: 2,
                                      right: 2,
                                      child: IconButton.filledTonal(
                                        visualDensity: VisualDensity.compact,
                                        onPressed: () => setState(() => _fotos = _fotos.where((item) => item.path != photo.path).toList()),
                                        icon: const Icon(Icons.close_rounded, size: 16),
                                        tooltip: 'Quitar foto',
                                      ),
                                    ),
                                  ],
                                ),
                              if (_fotos.length < 3)
                                OutlinedButton.icon(
                                  onPressed: online ? _selectPhotos : null,
                                  icon: const Icon(Icons.add_a_photo_outlined),
                                  label: const Text('Añadir foto'),
                                  style: OutlinedButton.styleFrom(minimumSize: const Size(0, 82)),
                                ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  FilledButton.icon(
                    onPressed: online && !_submitting ? _submit : null,
                    icon: _submitting
                        ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                        : const Icon(Icons.send_rounded),
                    label: Text(_submitting ? 'Enviando…' : 'Anunciar entrega'),
                  ),
                  if (!online)
                    const Padding(
                      padding: EdgeInsets.only(top: 8),
                      child: Text('Necesitas conexión para enviar el anuncio.', textAlign: TextAlign.center),
                    ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  DropdownMenuItem<String> _productoOption(Producto producto) => DropdownMenuItem(
        value: producto.id,
        child: Text(producto.nombre, overflow: TextOverflow.ellipsis),
      );
}
