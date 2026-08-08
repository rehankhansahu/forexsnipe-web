import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../services/data_provider.dart';
import '../theme/app_theme.dart';
import '../widgets/common_widgets.dart';

class SeasonalScreen extends StatefulWidget {
  const SeasonalScreen({super.key});
  @override State<SeasonalScreen> createState() => _SeasonalScreenState();
}

class _SeasonalScreenState extends State<SeasonalScreen> {
  String _category = 'Commodities';
  String? _pair;
  bool _loading = false;
  Map<int, Map<String, dynamic>> _data = {};

  static const _months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  final _categories = ['Forex','Indices','Stocks','Crypto','Commodities','Futures'];

  Future<void> _load(String pair, String category) async {
    setState(() { _loading = true; _pair = pair; _data = {}; });
    final dp = context.read<DataProvider>();
    final result = await dp.getSeasonality(pair, category);
    if (!mounted) return;
    setState(() { _loading = false; _data = result; });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final dp = context.watch<DataProvider>();
    final pairs = dp.pairs.where((p) => p.category == _category).toList();
    final currentMonth = DateTime.now().month;

    return Scaffold(
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const SectionHeader(label: 'Historical Tendency', title: 'Seasonal', titleAccent: 'Analysis'),
          const SizedBox(height: 16),

          SizedBox(
            height: 38,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _categories.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (ctx, i) {
                final cat = _categories[i];
                final sel = cat == _category;
                return GestureDetector(
                  onTap: () => setState(() { _category = cat; _pair = null; _data = {}; }),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 150),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    decoration: BoxDecoration(
                      color: sel ? AppColors.cyan.withOpacity(0.15) : (isDark ? AppColors.navyCard2 : AppColors.lightBorder),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: sel ? AppColors.cyan : Colors.transparent),
                    ),
                    child: Text(cat, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700,
                        color: sel ? AppColors.cyan : (isDark ? AppColors.mutedDark : AppColors.mutedLight))),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 12),

          SizedBox(
            height: 38,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: pairs.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (ctx, i) {
                final p = pairs[i];
                final sel = p.pair == _pair;
                return GestureDetector(
                  onTap: () => _load(p.pair, _category),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 150),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(
                      color: sel ? AppColors.gold.withOpacity(0.15) : (isDark ? AppColors.navyCard : AppColors.lightCard),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: sel ? AppColors.gold : (isDark ? AppColors.navyBorder : AppColors.lightBorder)),
                    ),
                    child: Text(p.pair, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700,
                        color: sel ? AppColors.gold : (isDark ? AppColors.mutedDark : AppColors.mutedLight))),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 18),

          if (_loading)
            const Center(child: Padding(padding: EdgeInsets.all(40), child: CircularProgressIndicator()))
          else if (_pair == null)
            Center(child: Padding(
              padding: const EdgeInsets.all(40),
              child: Text('Pick an instrument above to see its monthly seasonal tendency',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
            ))
          else if (_data.isEmpty)
            Center(child: Padding(
              padding: const EdgeInsets.all(40),
              child: Text('Not enough historical data for $_pair',
                  style: TextStyle(color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
            ))
          else ...[
            GlowCard(padding: const EdgeInsets.all(14), child: Row(children: [
              Icon(Icons.info_outline, size: 16, color: isDark ? AppColors.mutedDark : AppColors.mutedLight),
              const SizedBox(width: 8),
              Expanded(child: Text(
                  'Monthly returns for $_pair averaged across all available years (~13y) from Yahoo Finance. Past patterns do not guarantee future results.',
                  style: TextStyle(fontSize: 10.5, color: isDark ? AppColors.mutedDark : AppColors.mutedLight))),
            ])),
            const SizedBox(height: 14),
            ...List.generate(12, (idx) {
              final m = idx + 1;
              final stat = _data[m];
              final isCurrent = m == currentMonth;
              if (stat == null) return const SizedBox.shrink();
              final avg = stat['avg'] as double;
              final positive = stat['positive'] as int;
              final total = stat['total'] as int;
              final bullishPct = total > 0 ? (positive / total * 100) : 0.0;
              final color = avg >= 0 ? AppColors.green : AppColors.red;
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: GlowCard(
                  glowColor: isCurrent ? AppColors.gold : color,
                  padding: const EdgeInsets.all(14),
                  child: Row(children: [
                    SizedBox(
                      width: 46,
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(_months[idx], style: TextStyle(fontSize: 13, fontWeight: FontWeight.w900,
                            color: isCurrent ? AppColors.gold : (isDark ? AppColors.textDark : AppColors.textLight))),
                        if (isCurrent) Text('NOW', style: TextStyle(fontSize: 8, fontWeight: FontWeight.w700, color: AppColors.gold)),
                      ]),
                    ),
                    Expanded(
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(6),
                        child: LinearProgressIndicator(
                          value: (bullishPct / 100).clamp(0.0, 1.0),
                          minHeight: 20,
                          backgroundColor: AppColors.red.withOpacity(0.15),
                          valueColor: AlwaysStoppedAnimation(AppColors.green.withOpacity(0.7)),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    SizedBox(
                      width: 90,
                      child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                        Text('${avg >= 0 ? '+' : ''}${avg.toStringAsFixed(2)}%',
                            style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: color, fontFamily: 'monospace')),
                        Text('${bullishPct.toStringAsFixed(0)}% bullish ($positive/$total)',
                            style: TextStyle(fontSize: 9.5, color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
                      ]),
                    ),
                  ]),
                ),
              );
            }),
          ],
          const SizedBox(height: 20),
        ]),
      ),
    );
  }
}
