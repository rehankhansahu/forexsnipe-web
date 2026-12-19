import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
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
  String _seasonalView = 'Overview';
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
          const SizedBox(height: 14),
          Row(children: [
            Expanded(child: GestureDetector(
              onTap: () => setState(() => _seasonalView = 'Overview'),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                padding: const EdgeInsets.symmetric(vertical: 10),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: _seasonalView == 'Overview' ? AppColors.cyan.withOpacity(0.12) : Colors.transparent,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: _seasonalView == 'Overview' ? AppColors.cyan : (isDark ? AppColors.navyBorder : AppColors.lightBorder)),
                ),
                child: Text('Overview', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700,
                    color: _seasonalView == 'Overview' ? AppColors.cyan : (isDark ? AppColors.mutedDark : AppColors.mutedLight))),
              ),
            )),
            const SizedBox(width: 8),
            Expanded(child: GestureDetector(
              onTap: () => setState(() => _seasonalView = 'Index Chart'),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                padding: const EdgeInsets.symmetric(vertical: 10),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: _seasonalView == 'Index Chart' ? AppColors.cyan.withOpacity(0.12) : Colors.transparent,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: _seasonalView == 'Index Chart' ? AppColors.cyan : (isDark ? AppColors.navyBorder : AppColors.lightBorder)),
                ),
                child: Text('Index Chart', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700,
                    color: _seasonalView == 'Index Chart' ? AppColors.cyan : (isDark ? AppColors.mutedDark : AppColors.mutedLight))),
              ),
            )),
          ]),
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
            if (_seasonalView == 'Index Chart') ...[
            FutureBuilder<Map<String, dynamic>>(
              key: ValueKey('seasoncotidx_$_pair'),
              future: context.read<DataProvider>().getCotIndices(_pair!),
              builder: (ctx, snap) {
                final data = snap.data ?? {};
                if (data.isEmpty) return const SizedBox.shrink();
                final cotIndex = data['cotIndex'] as double?;
                final wilco = data['wilcoIndex'] as double?;
                final divergence = data['divergence'] as String? ?? 'Neutral';
                Color c(double? v) {
                  if (v == null) return AppColors.mutedDark;
                  if (v >= 80) return AppColors.red;
                  if (v <= 20) return AppColors.green;
                  return AppColors.gold;
                }
                return Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: GlowCard(
                    glowColor: AppColors.gold,
                    padding: const EdgeInsets.all(14),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('COT POSITIONING (INSTITUTIONAL)', style: TextStyle(fontSize: 10, letterSpacing: 1.5,
                          fontWeight: FontWeight.w700, color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
                      const SizedBox(height: 10),
                      Row(children: [
                        Expanded(child: Column(children: [
                          Text(cotIndex != null ? '${cotIndex.toStringAsFixed(0)}%' : '--',
                              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: c(cotIndex), fontFamily: 'monospace')),
                          Text('COT Index (Speculators)', textAlign: TextAlign.center, style: TextStyle(fontSize: 9, color: c(cotIndex))),
                        ])),
                        Expanded(child: Column(children: [
                          Text(wilco != null ? '${wilco.toStringAsFixed(0)}%' : '--',
                              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: c(wilco), fontFamily: 'monospace')),
                          Text('Wil-Co Index (Hedgers)', textAlign: TextAlign.center, style: TextStyle(fontSize: 9, color: c(wilco))),
                        ])),
                      ]),
                      if (_seasonalView == 'Index Chart' && (data['history'] as List?)?.isNotEmpty == true) ...[
                        const SizedBox(height: 14),
                        Builder(builder: (context) {
                        final history = data['history'] as List;
                        String fmtDate(int i) {
                          if (i < 0 || i >= history.length) return '';
                          final raw = (history[i]['date'] as String?) ?? '';
                          if (raw.length < 10) return '';
                          final parts = raw.substring(0, 10).split('-');
                          if (parts.length != 3) return '';
                          return '${parts[1]}/${parts[2]}';
                        }
                        final labelInterval = 8.0;
                        return SingleChildScrollView(scrollDirection: Axis.horizontal, reverse: true, child: SizedBox(width: (history.length * 9.0).clamp(MediaQuery.of(context).size.width - 80, 5000.0).toDouble(), height: 180, child: LineChart(
                            LineChartData(
                              minY: 0, maxY: 100,
                              gridData: FlGridData(show: true, horizontalInterval: 25, drawVerticalLine: false,
                                  getDrawingHorizontalLine: (v) => FlLine(color: (isDark ? Colors.white : Colors.black).withOpacity(0.06), strokeWidth: 1)),
                              titlesData: FlTitlesData(
                                rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                                topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                                bottomTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, reservedSize: 24, interval: labelInterval,
                                    getTitlesWidget: (v, meta) => Padding(
                                      padding: const EdgeInsets.only(top: 6),
                                      child: Text(fmtDate(v.toInt()), style: TextStyle(fontSize: 8, color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
                                    ))),
                                leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, reservedSize: 30, interval: 25,
                                    getTitlesWidget: (v, meta) => Text(v.toInt().toString(), style: TextStyle(fontSize: 9, color: isDark ? AppColors.mutedDark : AppColors.mutedLight)))),
                              ),
                              borderData: FlBorderData(show: false),
                              lineTouchData: LineTouchData(
                                enabled: true,
                                touchTooltipData: LineTouchTooltipData(
                                  getTooltipItems: (spots) => spots.map((s) {
                                    final label = s.barIndex == 0 ? 'COT Index' : s.barIndex == 1 ? 'RSI 26w' : 'Wil-Co';
                                    return LineTooltipItem('$label: ${s.y.toStringAsFixed(0)}%\n${fmtDate(s.x.toInt())}',
                                        TextStyle(fontSize: 10, color: s.bar.color ?? Colors.white, fontWeight: FontWeight.w700));
                                  }).toList(),
                                ),
                                getTouchedSpotIndicator: (barData, indicators) => indicators.map((i) => TouchedSpotIndicatorData(
                                  FlLine(color: (isDark ? Colors.white : Colors.black).withOpacity(0.3), strokeWidth: 1, dashArray: [4, 4]),
                                  FlDotData(show: true, getDotPainter: (spot, pct, bar, idx) => FlDotCirclePainter(radius: 3, color: bar.color ?? Colors.white, strokeWidth: 0)),
                                )).toList(),
                              ),
                              lineBarsData: [
                                LineChartBarData(
                                  spots: List.generate(history.length, (i) => FlSpot(i.toDouble(), (history[i]['cotIndex'] as double?) ?? 0)),
                                  isCurved: false, color: AppColors.cyan, barWidth: 2, dotData: const FlDotData(show: false)),
                                LineChartBarData(
                                  spots: List.generate(history.length, (i) => FlSpot(i.toDouble(), (history[i]['cotRsi26'] as double?) ?? 0)),
                                  isCurved: false, color: AppColors.red, barWidth: 2, dotData: const FlDotData(show: false)),
                                LineChartBarData(
                                  spots: List.generate(history.length, (i) => FlSpot(i.toDouble(), (history[i]['wilcoIndex'] as double?) ?? 0)),
                                  isCurved: false, color: AppColors.green, barWidth: 2, dotData: const FlDotData(show: false)),
                              ],
                            ),
                          ),
                          ),
                        );
                      }),
                      const SizedBox(height: 8),
                        Row(children: [
                          Container(width: 8, height: 8, decoration: const BoxDecoration(shape: BoxShape.circle, color: AppColors.cyan)),
                          const SizedBox(width: 4),
                          Text('COT Index', style: TextStyle(fontSize: 9, color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
                          const SizedBox(width: 10),
                          Container(width: 8, height: 8, decoration: const BoxDecoration(shape: BoxShape.circle, color: AppColors.red)),
                          const SizedBox(width: 4),
                          Text('RSI 26w', style: TextStyle(fontSize: 9, color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
                          const SizedBox(width: 10),
                          Container(width: 8, height: 8, decoration: const BoxDecoration(shape: BoxShape.circle, color: AppColors.green)),
                          const SizedBox(width: 4),
                          Text('Wil-Co', style: TextStyle(fontSize: 9, color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
                        ]),
                      ],
                      const SizedBox(height: 8),
                      Text(divergence, style: const TextStyle(fontSize: 11, color: AppColors.gold, fontWeight: FontWeight.w600)),
                    ]),
                  ),
                );
              },
            ),
          ],
            if (_seasonalView == 'Overview') ...[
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
          ],
          const SizedBox(height: 20),
        ]),
      ),
    );
  }
}







