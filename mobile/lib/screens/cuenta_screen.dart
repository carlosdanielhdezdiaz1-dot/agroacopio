import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/productor.dart';
import '../providers/cuenta_provider.dart';
import '../providers/lotes_provider.dart';
import '../providers/session_provider.dart';
import '../utils/formatters.dart';
import '../widgets/empty_state.dart';
import '../widgets/stat_tile.dart';

class CuentaScreen extends StatelessWidget {
  const CuentaScreen({super.key});

  Future<void> _refresh(BuildContext context, Productor productor) async {
    final lotes = context.read<LotesProvider>();
    final cuenta = context.read<CuentaProvider>();
    await lotes.load(productor);
    await cuenta.load(productor, lotes.lotes);
  }

  @override
  Widget build(BuildContext context) {
    final productor = context.watch<SessionProvider>().productor;
    if (productor == null) return const SizedBox.shrink();

    return Consumer<CuentaProvider>(
      builder: (context, cuenta, _) => RefreshIndicator(
        onRefresh: () => _refresh(context, productor),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          children: [
            Text('Mi cuenta', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            Text('Consulta lo acreditado y los pagos recibidos.', style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            const SizedBox(height: 16),
            StatTile(title: 'Total acreditado', value: formatMoney(cuenta.acreditado), icon: Icons.savings_outlined),
            const SizedBox(height: 10),
            StatTile(title: 'Total pagado', value: formatMoney(cuenta.pagado), icon: Icons.payments_outlined),
            const SizedBox(height: 10),
            StatTile(
              title: 'Saldo pendiente',
              value: formatMoney(cuenta.saldo),
              icon: Icons.account_balance_wallet_outlined,
              emphasized: true,
              subtitle: 'Saldo calculado con los lotes aceptados',
            ),
            const SizedBox(height: 22),
            Row(
              children: [
                Expanded(child: Text('Pagos recibidos', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800))),
                if (cuenta.loading) const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)),
              ],
            ),
            const SizedBox(height: 10),
            if (cuenta.error != null && cuenta.pagos.isEmpty)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [
                      Text(cuenta.error!, textAlign: TextAlign.center),
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        onPressed: () => _refresh(context, productor),
                        icon: const Icon(Icons.refresh_rounded),
                        label: const Text('Reintentar'),
                      ),
                    ],
                  ),
                ),
              )
            else if (cuenta.pagos.isEmpty)
              const Card(
                child: EmptyState(
                  icon: Icons.receipt_long_outlined,
                  title: 'Aún no tienes pagos registrados',
                  message: 'Cuando el centro registre un pago, aparecerá aquí.',
                ),
              )
            else
              ...cuenta.pagos.map(
                (pago) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Card(
                    child: ListTile(
                      leading: CircleAvatar(
                        backgroundColor: Theme.of(context).colorScheme.primaryContainer,
                        child: Icon(Icons.south_west_rounded, color: Theme.of(context).colorScheme.primary),
                      ),
                      title: Text(formatMoney(pago.monto), style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text([
                        formatDate(pago.fecha),
                        if (pago.nota.isNotEmpty) pago.nota,
                      ].join(' · ')),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
