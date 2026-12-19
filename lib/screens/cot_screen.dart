import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import '../theme/app_theme.dart';
import '../models/models.dart';
import '../models/sample_data.dart';
import '../widgets/common_widgets.dart';
import 'dart:math' as math;
import 'package:provider/provider.dart';
import '../services/data_provider.dart';

class CotScreen extends StatefulWidget {
  const CotScreen({super.key});
  @override State<CotScreen> createState() => _CotScreenState();
}

class _CotScreenState extends State<CotScreen> {
  String _category = 'Forex';
  String _cotView = 'Overview';
  int _selected = 0;

  final _categories = ['Forex','Indices','Stocks','Crypto','Commodities','Futures'];

  List<CotData> _filteredFrom(List<CotData> source) =>
      source.where((c) => c.category == _category).toList();

  Color _catColor(String cat) {
    switch (cat) {
      case 'Forex':       return AppColors.cyan;
      case 'Indices':     return AppColors.gold;
      case 'Stocks':      return AppColors.green;
      case 'Crypto':      return const Color(0xFFFF9800);
      case 'Commodities': return const Color(0xFFE040FB);
      case 'Futures':     return AppColors.red;
      default:            return AppColors.cyan;
    }
  }

  String _catEmoji(String cat) {
    switch (cat) {
      case 'Forex':       return '\u{1F4B1}';
      case 'Indices':     return '\u{1F4C8}';
      case 'Stocks':      return '\u{1F3E2}';
      case 'Crypto':      return '\u{20BF}';
      case 'Commodities': return '\u{1F6E2}';
      case 'Futures':     return '\u{1F52E}';
      default:            return '\u{1F4CA}';
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final dp       = context.watch<DataProvider>();
    final filtered = _filteredFrom(dp.cotData);
    final safeSelected = _selected.clamp(0, filtered.isEmpty ? 0 : filtered.length - 1);
    final cot = filtered.isEmpty ? null : filtered[safeSelected];
    final color = _catColor(_category);

    return Scaffold(
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const SectionHeader(label: 'CFTC.GOV · Barchart · CME Group', title: 'COT', titleAccent: 'Report'),
          const SizedBox(height: 14),
          Row(children: [
            Expanded(child: GestureDetector(
              onTap: () => setState(() => _cotView = 'Overview'),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                padding: const EdgeInsets.symmetric(vertical: 10),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: _cotView == 'Overview' ? AppColors.cyan.withOpacity(0.12) : Colors.transparent,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: _cotView == 'Overview' ? AppColors.cyan : (isDark ? AppColors.navyBorder : AppColors.lightBorder)),
                ),
                child: Text('Overview', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700,
                    color: _cotView == 'Overview' ? AppColors.cyan : (isDark ? AppColors.mutedDark : AppColors.mutedLight))),
              ),
            )),
            const SizedBox(width: 8),
            Expanded(child: GestureDetector(
              onTap: () => setState(() => _cotView = 'Index Chart'),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                padding: const EdgeInsets.symmetric(vertical: 10),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: _cotView == 'Index Chart' ? AppColors.cyan.withOpacity(0.12) : Colors.transparent,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: _cotView == 'Index Chart' ? AppColors.cyan : (isDark ? AppColors.navyBorder : AppColors.lightBorder)),
                ),
                child: Text('Index Chart', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700,
                    color: _cotView == 'Index Chart' ? AppColors.cyan : (isDark ? AppColors.mutedDark : AppColors.mutedLight))),
              ),
            )),
          ]),

          // Category chips
          SizedBox(
            height: 38,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _categories.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (ctx, i) {
                final cat = _categories[i];
                final sel = cat == _category;
                final cc  = _catColor(cat);
                return GestureDetector(
                  onTap: () => setState(() { _category = cat; _selected = 0; }),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    decoration: BoxDecoration(
                      color: sel ? cc.withOpacity(0.15) : (isDark ? AppColors.navyCard : AppColors.lightCard),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: sel ? cc : (isDark ? AppColors.navyBorder : AppColors.lightBorder)),
                    ),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Text(_catEmoji(cat), style: const TextStyle(fontSize: 12)),
                      const SizedBox(width: 5),
                      Text(cat, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700,
                          color: sel ? cc : (isDark ? AppColors.mutedDark : AppColors.mutedLight))),
                    ]),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 16),

          // Info banner
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: color.withOpacity(0.08),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: color.withOpacity(0.3)),
            ),
            child: Row(children: [
              Icon(Icons.info_outline, size: 16, color: color),
              const SizedBox(width: 8),
              Expanded(child: Text(
                cot != null
                    ? 'Data from CFTC.gov - Week ending ${cot.weekEnding} - Released every Friday'
                    : 'No COT data available for this category',
                style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w500),
              )),
            ]),
          ),
          const SizedBox(height: 16),

          if (cot == null)
            Center(child: Padding(
              padding: const EdgeInsets.all(40),
              child: Text('No data', style: TextStyle(color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
            ))
          else ...[
            // Pair selector
            SizedBox(
              height: 38,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: filtered.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (ctx, i) {
                  final sel = i == safeSelected;
                  return GestureDetector(
                    onTap: () => setState(() => _selected = i),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 200),
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                      decoration: BoxDecoration(
                        color: sel ? color : (isDark ? AppColors.navyCard : AppColors.lightCard),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: sel ? color : (isDark ? AppColors.navyBorder : AppColors.lightBorder)),
                      ),
                      child: Text(filtered[i].pair, style: TextStyle(
                        fontSize: 11, fontWeight: FontWeight.w700, fontFamily: 'monospace',
                        color: sel ? Colors.white : (isDark ? AppColors.textDark : AppColors.textLight),
                      )),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 16),

            if (_cotView == 'Overview') ...[
            // Donut + Stats
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(
                child: GlowCard(
                  glowColor: color,
                  padding: const EdgeInsets.all(20),
                  child: Column(children: [
                    Text('NET POSITIONING', style: TextStyle(
                        fontSize: 10, letterSpacing: 2, fontWeight: FontWeight.w700, color: color)),
                    const SizedBox(height: 12),
                    SizedBox(width: 120, height: 120,
                        child: CustomPaint(painter: _DonutPainter(pct: cot.bullishPct / 100, color: color))),
                    const SizedBox(height: 10),
                    Text('${cot.bullishPct.toStringAsFixed(1)}% LONG',
                        style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: AppColors.green)),
                    Text('${(100 - cot.bullishPct).toStringAsFixed(1)}% SHORT',
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppColors.red)),
                  ]),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: GlowCard(padding: const EdgeInsets.all(14), child: Column(children: [
                  _InfoRow('Open Int.',   _fmt(cot.openInterest)),
                  _InfoRow('NC Long',     _fmt(cot.nonCommercialLong)),
                  _InfoRow('NC Short',    _fmt(cot.nonCommercialShort)),
                  _InfoRow('Net',         _fmt(cot.ncNetLong.toInt()),
                      color: cot.ncNetLong > 0 ? AppColors.green : AppColors.red),
                  _InfoRow('Com. Long',   _fmt(cot.commercialLong)),
                  _InfoRow('Com. Short',  _fmt(cot.commercialShort)),
                  _InfoRow('Sm. Long',    _fmt(cot.smallTraderLong)),
                  _InfoRow('Sm. Short',   _fmt(cot.smallTraderShort)),
                ])),
              ),
            ]),
            const SizedBox(height: 16),

            ],
            if (_cotView == 'Index Chart') ...[
            // COT Index / RSI / Wil-Co Index
            FutureBuilder<Map<String, dynamic>>(
              key: ValueKey('cotidx_${cot.pair}'),
              future: dp.getCotIndices(cot.pair),
              builder: (ctx, snap) {
                if (snap.connectionState == ConnectionState.waiting) {
                  return GlowCard(padding: const EdgeInsets.all(18), child: Row(children: [
                    const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)),
                    const SizedBox(width: 12),
                    Text('Loading COT Index...', style: TextStyle(fontSize: 12, color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
                  ]));
                }
                final data = snap.data ?? {};
                if (data.isEmpty) return const SizedBox.shrink();
                final cotIndex = data['cotIndex'] as double?;
                final rsi26 = data['cotRsi26'] as double?;
                final rsi52 = data['cotRsi52'] as double?;
                final wilco = data['wilcoIndex'] as double?;
                final divergence = data['divergence'] as String? ?? 'Neutral';
                final weeks = data['weeksOfData'] as int? ?? 0;

                Color badgeColor(double? v) {
                  if (v == null) return AppColors.mutedDark;
                  if (v >= 80) return AppColors.red;
                  if (v <= 20) return AppColors.green;
                  return AppColors.gold;
                }

                Widget badge(String label, double? v) {
                  return Expanded(child: Container(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    margin: const EdgeInsets.symmetric(horizontal: 3),
                    decoration: BoxDecoration(color: badgeColor(v).withOpacity(0.1), borderRadius: BorderRadius.circular(10)),
                    child: Column(children: [
                      Text(v != null ? '${v.toStringAsFixed(0)}%' : '--',
                          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: badgeColor(v), fontFamily: 'monospace')),
                      const SizedBox(height: 2),
                      Text(label, textAlign: TextAlign.center, style: TextStyle(fontSize: 9, color: badgeColor(v))),
                    ]),
                  ));
                }

                return GlowCard(
                  glowColor: color,
                  padding: const EdgeInsets.all(18),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Text('COT INDEX & RSI', style: TextStyle(fontSize: 10, letterSpacing: 2, fontWeight: FontWeight.w700, color: color)),
                      const Spacer(),
                      Text('$weeks wks', style: TextStyle(fontSize: 9, color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
                    ]),
                    const SizedBox(height: 12),
                    Row(children: [
                      badge('COT Index (3yr)', cotIndex),
                      badge('RSI 26wk', rsi26),
                      badge('RSI 52wk', rsi52),
                      badge('Wil-Co', wilco),
                    ]),
                    if ((data['history'] as List?)?.isNotEmpty == true) ...[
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
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                      decoration: BoxDecoration(color: AppColors.gold.withOpacity(0.08), borderRadius: BorderRadius.circular(8)),
                      child: Text(divergence, style: TextStyle(fontSize: 11, color: AppColors.gold, fontWeight: FontWeight.w600)),
                    ),
                  ]),
                );
              },
            ),
          ],
            const SizedBox(height: 16),

            if (_cotView == 'Overview') ...[
            // Bars
            GlowCard(
              glowColor: color,
              padding: const EdgeInsets.all(18),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('COMMITMENTS BREAKDOWN', style: TextStyle(
                    fontSize: 10, letterSpacing: 2, fontWeight: FontWeight.w700, color: color)),
                const SizedBox(height: 16),
                CotBar(label: 'Non-Commercial - Long',  value: cot.nonCommercialLong,   fraction: cot.nonCommercialLong  / (cot.openInterest * 0.6), color: AppColors.green),
                CotBar(label: 'Non-Commercial - Short', value: -cot.nonCommercialShort, fraction: cot.nonCommercialShort / (cot.openInterest * 0.6), color: AppColors.red),
                CotBar(label: 'Commercial - Long',      value: cot.commercialLong,       fraction: cot.commercialLong     / (cot.openInterest * 0.6), color: color),
                CotBar(label: 'Commercial - Short',     value: -cot.commercialShort,     fraction: cot.commercialShort    / (cot.openInterest * 0.6), color: AppColors.red.withOpacity(0.7)),
                CotBar(label: 'Small Traders - Long',   value: cot.smallTraderLong,      fraction: cot.smallTraderLong    / (cot.openInterest * 0.6), color: AppColors.gold),
              ]),
            ),
            const SizedBox(height: 14),

            // How to read
            GlowCard(padding: const EdgeInsets.all(14), child: Column(
                crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('HOW TO READ COT', style: TextStyle(
                  fontSize: 10, letterSpacing: 2, fontWeight: FontWeight.w700,
                  color: isDark ? AppColors.cyan : const Color(0xFF0088AA))),
              const SizedBox(height: 10),
              _ExplainRow('\u{1F7E2} Non-Commercials', 'Hedge funds & speculators - strongest signal'),
              _ExplainRow('\u{1F534} Commercials',     'Hedgers - usually opposite to trend'),
              _ExplainRow('\u{1F7E1} Small Traders',   'Retail - contrarian signal at extremes'),
              _ExplainRow('\u{1F4CA} Net Position',    'Increasing net longs = bullish bias'),
            ])),
            ],
          ],
          const SizedBox(height: 20),
        ]),
      ),
    );
  }

  Widget _InfoRow(String label, String value, {Color? color}) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: TextStyle(fontSize: 11, color: isDark ? AppColors.mutedDark : AppColors.mutedLight)),
        Text(value,  style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, fontFamily: 'monospace', color: color)),
      ]),
    );
  }

  Widget _ExplainRow(String label, String desc) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
        const SizedBox(width: 8),
        Expanded(child: Text(desc, style: TextStyle(fontSize: 11, color: isDark ? AppColors.mutedDark : AppColors.mutedLight))),
      ]),
    );
  }

  String _fmt(int v) {
    if (v.abs() >= 1000000) return '${(v / 1000000).toStringAsFixed(1)}M';
    if (v.abs() >= 1000)    return '${(v / 1000).toStringAsFixed(1)}K';
    return v.toString();
  }
}

class _DonutPainter extends CustomPainter {
  final double pct;
  final Color color;
  _DonutPainter({required this.pct, required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2, cy = size.height / 2;
    final r  = math.min(cx, cy) - 8;
    const sw = 16.0, start = -math.pi / 2;

    canvas.drawCircle(Offset(cx, cy), r,
        Paint()..color = AppColors.navyCard2..style = PaintingStyle.stroke..strokeWidth = sw..strokeCap = StrokeCap.round);
    canvas.drawArc(Rect.fromCircle(center: Offset(cx, cy), radius: r), start, 2 * math.pi * pct, false,
        Paint()..color = AppColors.green..style = PaintingStyle.stroke..strokeWidth = sw..strokeCap = StrokeCap.round);
    canvas.drawArc(Rect.fromCircle(center: Offset(cx, cy), radius: r), start + 2*math.pi*pct, 2*math.pi*(1-pct), false,
        Paint()..color = AppColors.red.withOpacity(0.7)..style = PaintingStyle.stroke..strokeWidth = sw..strokeCap = StrokeCap.round);

    final tp = TextPainter(
        text: TextSpan(text: '${(pct*100).toStringAsFixed(0)}%',
            style: TextStyle(fontSize: size.width*0.18, fontWeight: FontWeight.w900, color: color, fontFamily: 'monospace')),
        textDirection: TextDirection.ltr)..layout();
    tp.paint(canvas, Offset(cx - tp.width/2, cy - tp.height/2));
  }

  @override bool shouldRepaint(_DonutPainter old) => old.pct != pct;
}













