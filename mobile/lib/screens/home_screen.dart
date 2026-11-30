import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/session_provider.dart';
import '../widgets/offline_banner.dart';
import 'anunciar_screen.dart';
import 'cuenta_screen.dart';
import 'lotes_screen.dart';
import 'precios_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _selectedIndex = 0;

  @override
  Widget build(BuildContext context) {
    final productor = context.watch<SessionProvider>().productor;
    final name = productor?.nombre.split(' ').first ?? 'Productor';
    final screens = <Widget>[
      const LotesScreen(),
      AnunciarScreen(onCreated: () => setState(() => _selectedIndex = 0)),
      const CuentaScreen(),
      const PreciosScreen(),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Text('Hola, $name'),
        actions: [
          IconButton(
            tooltip: 'Cerrar sesión',
            onPressed: () => context.read<SessionProvider>().logout(),
            icon: const Icon(Icons.logout_rounded),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            OfflineBanner(isOnline: context.watch<SessionProvider>().isOnline),
            Expanded(child: IndexedStack(index: _selectedIndex, children: screens)),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (index) => setState(() => _selectedIndex = index),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.inventory_2_outlined), selectedIcon: Icon(Icons.inventory_2), label: 'Lotes'),
          NavigationDestination(icon: Icon(Icons.add_circle_outline), selectedIcon: Icon(Icons.add_circle), label: 'Anunciar'),
          NavigationDestination(icon: Icon(Icons.account_balance_wallet_outlined), selectedIcon: Icon(Icons.account_balance_wallet), label: 'Cuenta'),
          NavigationDestination(icon: Icon(Icons.sell_outlined), selectedIcon: Icon(Icons.sell), label: 'Precios'),
        ],
      ),
    );
  }
}
