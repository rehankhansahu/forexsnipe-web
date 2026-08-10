import 'package:flutter/material.dart';
import 'package:timezone/timezone.dart' as tz;
import 'notification_service.dart';
import 'dart:async';
import 'dart:convert';
import 'dart:math';
import '../models/models.dart';
import '../models/sample_data.dart';
import 'api_service.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'dart:convert';

class DataProvider extends ChangeNotifier {
  final _api = ApiService();
  final _rng = Random();

  List<ForexPair>     _pairs     = List.from(SampleData.pairs);
  final _notif = NotificationService();
  final Map<String, String> _lastActual = {};

  static const _cotExactNames = {
    'EUR/USD': 'EURO FX - CHICAGO MERCANTILE EXCHANGE',
    'GBP/USD': 'BRITISH POUND - CHICAGO MERCANTILE EXCHANGE',
    'USD/JPY': 'JAPANESE YEN - CHICAGO MERCANTILE EXCHANGE',
    'AUD/USD': 'AUSTRALIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE',
    'USD/CAD': 'CANADIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE',
    'USD/CHF': 'SWISS FRANC - CHICAGO MERCANTILE EXCHANGE',
    'NZD/USD': 'NEW ZEALAND DOLLAR - CHICAGO MERCANTILE EXCHANGE',
    'USD/MXN': 'MEXICAN PESO - CHICAGO MERCANTILE EXCHANGE',
    'USD/ZAR': 'SOUTH AFRICAN RAND - CHICAGO MERCANTILE EXCHANGE',
    'USD/BRL': 'BRAZILIAN REAL - CHICAGO MERCANTILE EXCHANGE',
    'XAU/USD': 'GOLD - COMMODITY EXCHANGE INC.',
    'XAG/USD': 'SILVER - COMMODITY EXCHANGE INC.',
    'WTI OIL': 'WTI FINANCIAL CRUDE OIL - NEW YORK MERCANTILE EXCHANGE',
    'WHEAT': 'WHEAT-SRW - CHICAGO BOARD OF TRADE',
    'CORN': 'CORN - CHICAGO BOARD OF TRADE',
    'PALLADIUM': 'PALLADIUM - NEW YORK MERCANTILE EXCHANGE',
    'SOYBEANS': 'SOYBEANS - CHICAGO BOARD OF TRADE',
    'SUGAR': 'SUGAR NO. 11 - ICE FUTURES U.S.',
    'COFFEE': 'COFFEE C - ICE FUTURES U.S.',
    'COCOA': 'COCOA - ICE FUTURES U.S.',
    'LEAN HOGS': 'LEAN HOGS - CHICAGO MERCANTILE EXCHANGE',
    'LIVE CATTLE': 'LIVE CATTLE - CHICAGO MERCANTILE EXCHANGE',
    'ROUGH RICE': 'ROUGH RICE - CHICAGO BOARD OF TRADE',
    'LUMBER': 'LUMBER - CHICAGO MERCANTILE EXCHANGE',
  };

  Future<Map<String, dynamic>> getCotIndices(String pair) async {
    final exactName = _cotExactNames[pair];
    if (exactName == null) return {};
    final raw = await _api.getCotHistoryExact(exactName);
    if (raw.length < 27) return {};

    int pi(dynamic v) => int.tryParse(v?.toString().replaceAll(',', '') ?? '0') ?? 0;
    final chrono = raw.reversed.toList();
    final ncNet = <double>[];
    final commNet = <double>[];
    final dates = <String>[];
    for (final item in chrono) {
      final ncL = pi(item['noncomm_positions_long_all']);
      final ncS = pi(item['noncomm_positions_short_all']);
      final cL  = pi(item['comm_positions_long_all']);
      final cS  = pi(item['comm_positions_short_all']);
      ncNet.add((ncL - ncS).toDouble());
      commNet.add((cL - cS).toDouble());
      dates.add(item['report_date_as_yyyy_mm_dd']?.toString() ?? '');
    }

    double? indexOf(List<double> series, int lookback) {
      if (series.length < lookback || lookback == 0) return null;
      final window = series.sublist(series.length - lookback);
      final curr = window.last;
      final mn = window.reduce((a, b) => a < b ? a : b);
      final mx = window.reduce((a, b) => a > b ? a : b);
      if (mx == mn) return 50.0;
      return (curr - mn) / (mx - mn) * 100;
    }

    final longLookback = ncNet.length < 156 ? ncNet.length : 156;
    final cotIndex   = indexOf(ncNet, longLookback);
    final cotRsi26   = indexOf(ncNet, 26);
    final cotRsi52   = indexOf(ncNet, 52);
    final wilcoIndex = indexOf(commNet, longLookback);

    String divergence = 'Neutral';
    if (cotIndex != null && wilcoIndex != null) {
      if (cotIndex > 80 && wilcoIndex < 20) {
        divergence = 'Extreme divergence - historically a TOP zone';
      } else if (cotIndex < 20 && wilcoIndex > 80) {
        divergence = 'Extreme divergence - historically a BOTTOM zone';
      } else if ((cotIndex - wilcoIndex).abs() < 15 && cotIndex > 35 && cotIndex < 65) {
        divergence = 'Convergence - historically a reversal watch zone';
      }
    }

    final historySeries = <Map<String, dynamic>>[];
    final startIdx = 27; // show the fullest available history (up to ~3 years), not just a recent slice
    for (var i = startIdx; i < ncNet.length; i++) {
      final w = ncNet.sublist(0, i + 1);
      final wc = commNet.sublist(0, i + 1);
      final lb = w.length < 156 ? w.length : 156;
      final idxLong = indexOf(w, lb);
      final idx26 = indexOf(w, 26);
      final idxWilco = indexOf(wc, lb);
      if (idxLong != null && idx26 != null) {
        historySeries.add({'date': dates[i], 'cotIndex': idxLong, 'cotRsi26': idx26, 'wilcoIndex': idxWilco});
      }
    }

    return {
      'cotIndex': cotIndex, 'cotRsi26': cotRsi26, 'cotRsi52': cotRsi52,
      'wilcoIndex': wilcoIndex, 'divergence': divergence,
      'weeksOfData': ncNet.length, 'history': historySeries,
    };
  }

  String? _yahooSymbolFor(String pair, String category) {
    switch (category) {
      case 'Commodities':
        const m = {
          'XAU/USD':'GC=F','XAG/USD':'SI=F','PLATINUM':'PL=F','PALLADIUM':'PA=F',
          'WTI OIL':'CL=F','BRENT':'BZ=F','NAT GAS':'NG=F','COPPER':'HG=F',
          'WHEAT':'ZW=F','CORN':'ZC=F','COTTON':'CT=F','SOYBEANS':'ZS=F',
          'SUGAR':'SB=F','COFFEE':'KC=F','COCOA':'CC=F','OATS':'ZO=F',
          'LEAN HOGS':'HE=F','LIVE CATTLE':'LE=F','ROUGH RICE':'ZR=F','LUMBER':'LBS=F',
        };
        return m[pair];
      case 'Indices':
        const m = {
          'S&P 500':'^GSPC','NASDAQ':'^IXIC','DOW JONES':'^DJI','FTSE 100':'^FTSE',
          'DAX 40':'^GDAXI','NIKKEI':'^N225','CAC 40':'^FCHI','HANG SENG':'^HSI',
          'ASX 200':'^AXJO','VIX':'^VIX','KOSPI':'^KS11','SENSEX':'^BSESN',
          'BOVESPA':'^BVSP','TSX':'^GSPTSE','IBEX 35':'^IBEX','FTSE MIB':'FTSEMIB.MI',
          'SMI':'^SSMI','AEX':'^AEX','STI':'^STI','SHANGHAI':'000001.SS',
        };
        return m[pair];
      case 'Futures':
        const m = {
          'ES1! SPX':'ES=F','NQ1! NAS':'NQ=F','GC1! GOLD':'GC=F','CL1! OIL':'CL=F',
          'ZB1! BOND':'ZB=F','SI1! SILV':'SI=F','HG1! COP':'HG=F','YM1! DOW':'YM=F',
          'RTY1! RUS':'RTY=F','6E1! EUR':'6E=F','6B1! GBP':'6B=F','6J1! JPY':'6J=F',
          'ZN1! 10Y':'ZN=F','ZF1! 5Y':'ZF=F','RB1! GAS':'RB=F','HO1! HEAT':'HO=F',
          'PA1! PALL':'PA=F','PL1! PLAT':'PL=F','NG1! NGAS':'NG=F','ZS1! SOY':'ZS=F',
        };
        return m[pair];
      case 'Stocks':
        return pair;
      case 'Forex':
        final parts = pair.split('/');
        if (parts.length == 2) return '${parts[0]}${parts[1]}=X';
        return null;
      case 'Crypto':
        final parts = pair.split('/');
        if (parts.length == 2) return '${parts[0]}-${parts[1]}';
        return '$pair-USD';
      default:
        return null;
    }
  }

  Future<Map<int, Map<String, dynamic>>> getSeasonality(String pair, String category) async {
    final symbol = _yahooSymbolFor(pair, category);
    if (symbol == null) return {};
    final history = await _api.getYahooHistory(symbol);
    if (history.length < 13) return {};
    final byMonth = <int, List<double>>{};
    for (var i = 1; i < history.length; i++) {
      final prev = history[i - 1]['close'] as double;
      final curr = history[i]['close'] as double;
      if (prev <= 0) continue;
      final pct = (curr - prev) / prev * 100;
      final month = (history[i]['date'] as DateTime).month;
      byMonth.putIfAbsent(month, () => []).add(pct);
    }
    final out = <int, Map<String, dynamic>>{};
    byMonth.forEach((month, list) {
      final avg = list.reduce((a, b) => a + b) / list.length;
      final positive = list.where((v) => v > 0).length;
      out[month] = {'avg': avg, 'positive': positive, 'total': list.length};
    });
    return out;
  }
  List<NewsItem>      _news      = List.from(SampleData.news);
  List<WorldEvent>    _worldEvents = [];
  List<CalendarEvent> _calendar  = List.from(SampleData.calendar);
  List<CotData>       _cotData   = List.from(SampleData.cotData);
  List<SentimentData> _sentiment = List.from(SampleData.sentiment);
  List<SentimentData> _liveSentiment = [];

  Map<String, double> _prevPrices = {};
  bool      _isLoading = false;
  DateTime? _lastUpdated;

  Map<String,bool> _apiStatus = {
    'forex':false,'crypto':false,'stocks':false,
    'indices':false,'commodities':false,'futures':false,
    'news':false,'calendar':false,'cot':false,
  };

  List<ForexPair>     get pairs       => _pairs;
  List<NewsItem>      get news        => _news;
  List<WorldEvent>    get worldEvents => _worldEvents;
  List<CalendarEvent> get calendar    => _calendar;
  List<CotData>       get cotData     => _cotData;
  List<SentimentData> get sentiment {
    final cotMap = {for (final c in _cotData) c.pair: c};
    final liveMap = <String, SentimentData>{};
    for (final s in _liveSentiment) {
      liveMap[s.pair.replaceAll('/', '').toUpperCase()] = s;
    }
    final list = <SentimentData>[];
    for (final p in _pairs) {
      final key = p.pair.replaceAll('/', '').toUpperCase();
      final live = liveMap[key];
      if (live != null) {
        list.add(SentimentData(
          pair: p.pair, longPct: live.longPct, shortPct: live.shortPct,
          source: 'Myfxbook', category: p.category,
        ));
        continue;
      }
      final c = cotMap[p.pair];
      double longPct;
      String source;
      if (c != null) {
        final totalLong  = c.nonCommercialLong + c.commercialLong + c.smallTraderLong;
        final totalShort = c.nonCommercialShort + c.commercialShort + c.smallTraderShort;
        final total      = totalLong + totalShort;
        if (total > 0) {
          longPct = totalLong / total * 100;
          source  = 'CFTC COT';
        } else {
          longPct = _momentumSentiment(p);
          source  = 'Momentum';
        }
      } else {
        longPct = _momentumSentiment(p);
        source  = 'Momentum';
      }
      list.add(SentimentData(
        pair: p.pair, longPct: longPct, shortPct: 100 - longPct,
        source: source, category: p.category,
      ));
    }
    return list;
  }

  double _momentumSentiment(ForexPair p) {
    final clamped = p.changePct.clamp(-2.0, 2.0);
    final bias = 50 - (clamped * 8);
    return bias.clamp(15.0, 85.0);
  }
  bool                get isLoading   => _isLoading;
  DateTime?           get lastUpdated => _lastUpdated;
  Map<String,bool>    get apiStatus   => _apiStatus;

  Timer? _priceTimer, _newsTimer, _calendarTimer, _worldTimer, _cotTimer, _sentimentTimer;

  Future<void> initialize() async {
    _isLoading = true;
    notifyListeners();
    for (final p in _pairs) { _prevPrices[p.pair] = p.price; }
    try {
      await Future.wait([
        _fetchForex(), _fetchCrypto(), _fetchAllNews(),
        _fetchCalendar(), _fetchCot(), _fetchWorldEvents(), _fetchSentiment(),
      ]);
      await Future.wait([_fetchIndices(), _fetchCommodities(), _fetchFutures()]);
      _fetchStocks();
    } catch (e) { print('Init error: $e'); }
    _isLoading = false;
    _lastUpdated = DateTime.now();
    notifyListeners();
    _startTimers();
  }

  void _startTimers() {
    _priceTimer = Timer.periodic(const Duration(seconds: 30), (_) async {
      for (final p in _pairs) { _prevPrices[p.pair] = p.price; }
      await Future.wait([
        _fetchForex(), _fetchCrypto(),
        _fetchIndices(), _fetchCommodities(), _fetchFutures(),
      ]);
    });
    _newsTimer     = Timer.periodic(const Duration(minutes: 5),  (_) => _fetchAllNews());
    _worldTimer    = Timer.periodic(const Duration(minutes: 5),  (_) => _fetchWorldEvents());
    _cotTimer      = Timer.periodic(const Duration(minutes: 30), (_) => _fetchCot());
    _calendarTimer   = Timer.periodic(const Duration(minutes: 15), (_) => _fetchCalendar());
    _sentimentTimer  = Timer.periodic(const Duration(minutes: 20), (_) => _fetchSentiment());
  }

  Future<void> _fetchForex() async {
    try {
      // Uses CurrencyFreaks (1 min) -> Frankfurter -> ExchangeRate cascade
      final rates = await _api.getBestForexRates();
      if (rates.isEmpty) return;

      _pairs = _pairs.map((p) {
        if (p.category != 'Forex') return p;
        double np = 0;
        final parts = p.pair.split('/');
        if (parts.length == 2) {
          np = _api.getPairPrice(rates, parts[0], parts[1]);
        }
        if (np <= 0) return _jitter(p);
        final prev   = _prevPrices[p.pair] ?? p.price;
        final change = np - prev;
        final chgPct = prev > 0 ? (change / prev) * 100 : 0.0;
        return ForexPair(
          pair: p.pair, flag: p.flag, price: np,
          change: change, changePct: chgPct, isUp: change >= 0,
          spark: [...p.spark.skip(1), np], category: p.category,
        );
      }).toList();

      _apiStatus['forex'] = true;
      _lastUpdated = DateTime.now();
      notifyListeners();
    } catch (e) { print('Forex: $e'); }
  }

  Future<void> _fetchCrypto() async {
    try {
      final crypto = await _api.getCryptoPrices();
      if (crypto.isEmpty) return;
      const cm = {
        'BTC/USD': 'bitcoin', 'ETH/USD': 'ethereum',
        'BNB/USD': 'binancecoin', 'SOL/USD': 'solana',
        'XRP/USD': 'ripple', 'ADA/USD': 'cardano',
        'DOGE': 'dogecoin', 'AVAX': 'avalanche-2',
        'LINK': 'chainlink', 'DOT': 'polkadot',
      };
      _pairs = _pairs.map((p) {
        if (p.category != 'Crypto') return p;
        final d = crypto[p.pair] as Map<String, dynamic>?;
        if (d == null) return _jitter(p);
        final price  = (d['price']     as num?)?.toDouble() ?? p.price;
        final chgPct = (d['changePct'] as num?)?.toDouble() ?? 0.0;
        final change = (d['change']    as num?)?.toDouble() ?? 0.0;
        final raw    = (d['sparkline'] as List?)?.map((e) => (e as num).toDouble()).toList() ?? <double>[];
        final spark  = raw.length > 10 ? raw.sublist(raw.length - 10) : raw;
        return ForexPair(
          pair: p.pair, flag: p.flag, price: price,
          change: change, changePct: chgPct, isUp: chgPct >= 0,
          spark: spark.isEmpty ? [...p.spark.skip(1), price] : spark,
          category: p.category,
        );
      }).toList();
      _apiStatus['crypto'] = true;
      notifyListeners();
    } catch (e) { print('Crypto: $e'); }
  }

  Future<void> _fetchIndices() async {
    try {
      final data = await _api.getIndicesData();
      if (data.isEmpty) return;
      _pairs = _pairs.map((p) {
        if (p.category != 'Indices') return p;
        final d = data[p.pair];
        return d == null ? _jitter(p) : _makeYahoo(p, d);
      }).toList();
      _apiStatus['indices'] = true;
      notifyListeners();
    } catch (e) { print('Indices: $e'); }
  }

  Future<void> _fetchStocks() async {
    const stocks = ['AAPL','TSLA','NVDA','GOOGL','MSFT','AMZN','META','NFLX','JPM','BABA','V','MA','JNJ','WMT','PG','HD','DIS','BAC','XOM','KO','PEP','COST','ORCL','ADBE','CRM','INTC','AMD','CSCO','PFE','NKE'];
    for (final sym in stocks) {
      try {
        var d = await _api.getTiingoQuote(sym);
        if (d.isEmpty) d = await _api.getYahooQuote(sym);
        if (d.isNotEmpty) {
          _pairs = _pairs.map((p) {
            if (p.pair != sym) return p;
            final spark = (d['spark'] as List?)?.isNotEmpty == true
                ? List<double>.from(d['spark'] as List)
                : [...p.spark.skip(1), d['price'] as double];
            return ForexPair(
              pair: p.pair, flag: p.flag,
              price:     d['price']     as double,
              change:    d['change']    as double,
              changePct: d['changePct'] as double,
              isUp:      (d['changePct'] as double) >= 0,
              spark: spark, category: p.category,
            );
          }).toList();
          notifyListeners();
        }
      } catch (e) { print('Stock (): $e'); }
      await Future.delayed(const Duration(milliseconds: 300));
    }
    _apiStatus['stocks'] = true;
    notifyListeners();
  }

  Future<void> _fetchCommodities() async {
    try {
      // getCommoditiesData() already merges GoldAPI (XAU/XAG real-time) + Yahoo (oil/gas/etc)
      final data = await _api.getCommoditiesData();
      if (data.isEmpty) return;
      _pairs = _pairs.map((p) {
        if (p.category != 'Commodities') return p;
        final d = data[p.pair];
        if (d == null) return _jitter(p);
        final prev   = _prevPrices[p.pair] ?? p.price;
        final price  = (d['price'] as num?)?.toDouble() ?? p.price;
        // For GoldAPI items, changePct already comes from API; for Yahoo items too.
        final apiChgPct = (d['changePct'] as num?)?.toDouble();
        final change = price - prev;
        final chgPct = apiChgPct != null && apiChgPct != 0
            ? apiChgPct
            : (prev > 0 ? (change / prev) * 100 : 0.0);
        final raw = d['spark'] as List?;
        List<double> spark;
        if (raw != null && raw.isNotEmpty) {
          spark = raw.map((e) => (e as num).toDouble()).toList();
          if (spark.length > 10) spark = spark.sublist(spark.length - 10);
        } else {
          spark = [...p.spark.skip(1), price];
        }
        return ForexPair(
          pair: p.pair, flag: p.flag, price: price,
          change: change, changePct: chgPct, isUp: change >= 0,
          spark: spark, category: p.category,
        );
      }).toList();
      _apiStatus['commodities'] = true;
      notifyListeners();
    } catch (e) { print('Commodities: $e'); }
  }

  Future<void> _fetchFutures() async {
    try {
      final data = await _api.getFuturesData();
      if (data.isEmpty) return;
      _pairs = _pairs.map((p) {
        if (p.category != 'Futures') return p;
        final d = data[p.pair];
        return d == null ? _jitter(p) : _makeYahoo(p, d);
      }).toList();
      _apiStatus['futures'] = true;
      notifyListeners();
    } catch (e) { print('Futures: $e'); }
  }

  Future<void> _fetchAllNews() async {
    try {
      final results = await Future.wait([
        _api.getReutersNews(),
        _api.getMarketWatchNews(),
        _api.getCnbcNews(),
        _api.getInvestingNews('forex'),
        _api.getInvestingNews('crypto'),
        _api.getInvestingNews('stocks'),
        _api.getInvestingNews('commodities'),
        _api.getFinnhubNews('forex'),
        _api.getFinnhubNews('crypto'),
        _api.getFinnhubNews('general'),
        _api.getFinnhubCompanyNews('AAPL'),
        _api.getStockNews(),
        _api.getIndicesNews(),
        _api.getCommodityNews(),
        _api.getMediastackForexNews(),
        _api.getMediastackCryptoNews(),
        _api.getMediastackCommodityNews(),
      ]);
      final all = <NewsItem>[];
      all.addAll(_parseRss(results[0],      'Forex'));
      all.addAll(_parseRss(results[1],      'Stocks'));
      all.addAll(_parseRss(results[2],      'Indices'));
      all.addAll(_parseRss(results[3],      'Forex'));
      all.addAll(_parseRss(results[4],      'Crypto'));
      all.addAll(_parseRss(results[5],      'Stocks'));
      all.addAll(_parseRss(results[6],      'Commodities'));
      all.addAll(_parseRss(results[7],  'Forex'));
      all.addAll(_parseRss(results[8],  'Crypto'));
      all.addAll(_parseRss(results[9],  'Indices'));
      all.addAll(_parseRss(results[10], 'Stocks'));
      all.addAll(_parseRss(results[11], 'Stocks'));
      all.addAll(_parseRss(results[12], 'Indices'));
      all.addAll(_parseRss(results[13], 'Commodities'));
      all.addAll(_parseRss(results[14],   'Forex'));
      all.addAll(_parseRss(results[15],   'Crypto'));
      all.addAll(_parseRss(results[16],   'Commodities'));
      all.addAll(_parseRss(results[13], 'Futures'));
      all.addAll(_parseRss(results[2],  'Futures'));
      final seen   = <String>{};
      final unique = all.where((n) {
        final k = n.category + (n.title.length > 40 ? n.title.substring(0, 40) : n.title);
        if (seen.contains(k)) return false;
        seen.add(k);
        return n.title.isNotEmpty;
      }).toList();
      if (unique.isNotEmpty) {
        _news = unique;
        _apiStatus['news'] = true;
        notifyListeners();
      }
    } catch (e) { print('News: $e'); }
  }

  Future<void> _fetchWorldEvents() async {
    try {
      final results = await Future.wait([_api.getEarthquakes(), _api.getDisasters(), _api.getGdeltEvents()]);
      final quakes    = results[0];
      final disasters = results[1];
      final gdelt      = results[2];
      final events = <WorldEvent>[];
      for (final q in quakes) {
        final mag = (q['mag'] as num?)?.toDouble();
        final ms  = q['time'] as int?;
        DateTime? dt;
        if (ms != null) dt = DateTime.fromMillisecondsSinceEpoch(ms);
        events.add(WorldEvent(
          title: q['title'] ?? '',
          source: 'USGS',
          category: 'Earthquake',
          timeAgo: dt != null ? _ago(dt) : 'recent',
          url: q['url'] ?? '',
          magnitude: mag,
          lat: (q['lat'] as num?)?.toDouble(),
          lon: (q['lon'] as num?)?.toDouble(),
        ));
      }
      for (final d in disasters) {
        DateTime? dt;
        try { dt = DateTime.parse(d['date'] ?? ''); } catch (_) {}
        events.add(WorldEvent(
          title: d['title'] ?? '',
          source: 'NASA EONET',
          category: d['category'] ?? 'Event',
          timeAgo: dt != null ? _ago(dt) : 'recent',
          url: d['url'] ?? '',
          lat: (d['lat'] as num?)?.toDouble(),
          lon: (d['lon'] as num?)?.toDouble(),
        ));
      }
      for (final g in gdelt) {
        final title = g['title'] as String? ?? '';
        if (title.isEmpty) continue;
        DateTime? dt;
        try {
          final sd = g['seendate'] as String? ?? '';
          if (sd.length >= 8) {
            dt = DateTime.parse('${sd.substring(0,4)}-${sd.substring(4,6)}-${sd.substring(6,8)}');
          }
        } catch (_) {}
        events.add(WorldEvent(
          title: title,
          source: g['domain'] ?? 'GDELT',
          category: 'World',
          timeAgo: dt != null ? _ago(dt) : 'recent',
          url: g['url'] ?? '',
        ));
      }
      if (events.isNotEmpty) {
        _worldEvents = events;
        notifyListeners();
      }
    } catch (e) { print('WorldEvents: $e'); }
  }
  List<NewsItem> _parseRss(List<Map<String, dynamic>> raw, String cat) {
    return raw.map((item) {
      final t   = item['title']       as String? ?? '';
      final src = item['source']      as String? ?? 'RSS';
      final url = item['url']         as String? ?? '';
      final pub = item['publishedAt'] as String? ?? '';
      DateTime? dt; try { dt = DateTime.parse(pub); } catch (_) {}
      return NewsItem(
        source: src, title: t,
        timeAgo:   dt != null ? _ago(dt) : 'recent',
        sentiment: _sent(t), pairs: _det(t, cat), url: url, category: cat,
      );
    }).where((n) => n.title.isNotEmpty).toList();
  }

  Future<void> _fetchCalendar() async {
    try {
      final events = <CalendarEvent>[];
      final now = DateTime.now();

      // --- CPI (FRED release 10, series CPIAUCSL) ---
      final cpiDates = await _api.getFredReleaseDates(10);
      final cpiObs = await _api.getFredObservations('CPIAUCSL');
      if (cpiDates.isNotEmpty && cpiObs.length >= 2) {
        final latest = double.tryParse(cpiObs[0]['value'].toString()) ?? 0;
        final prev = double.tryParse(cpiObs[1]['value'].toString()) ?? 0;
        final nextDate = cpiDates.first['date'] as String? ?? '';
        events.add(CalendarEvent(
          time: '$nextDate 08:30 ET', currency: 'USD', event: 'Consumer Price Index (CPI)',
          impact: 'HIGH',
          actual: cpiObs[0]['value'].toString(),
          forecast: '',
          previous: cpiObs[1]['value'].toString(),
          isBetter: latest >= prev,
          category: 'Forex',
        ));
      }

      // --- NFP (FRED release 50, series PAYEMS) ---
      final nfpDates = await _api.getFredReleaseDates(50);
      final nfpObs = await _api.getFredObservations('PAYEMS');
      if (nfpDates.isNotEmpty && nfpObs.length >= 2) {
        final latest = double.tryParse(nfpObs[0]['value'].toString()) ?? 0;
        final prev = double.tryParse(nfpObs[1]['value'].toString()) ?? 0;
        final nextDate = nfpDates.first['date'] as String? ?? '';
        events.add(CalendarEvent(
          time: '$nextDate 08:30 ET', currency: 'USD', event: 'Non-Farm Payrolls (NFP)',
          impact: 'HIGH',
          actual: nfpObs[0]['value'].toString(),
          forecast: '',
          previous: nfpObs[1]['value'].toString(),
          isBetter: latest >= prev,
          category: 'Forex',
        ));
      }

      // --- FOMC (official 2026 Fed calendar, hardcoded - Fed publishes this a year ahead) ---
      const fomcDates2026 = [
        '2026-01-28', '2026-03-18', '2026-04-29', '2026-06-17',
        '2026-07-29', '2026-09-16', '2026-10-28', '2026-12-09',
      ];
      String nextFomc = '';
      for (final d in fomcDates2026) {
        if (DateTime.parse(d).isAfter(now.subtract(const Duration(days: 1)))) { nextFomc = d; break; }
      }
      final fedObs = await _api.getFredObservations('FEDFUNDS');
      String fedActual = '', fedPrev = '';
      if (fedObs.length >= 2) {
        fedActual = fedObs[0]['value'].toString();
        fedPrev = fedObs[1]['value'].toString();
      }
      if (nextFomc.isNotEmpty) {
        events.add(CalendarEvent(
          time: '$nextFomc 14:00 ET', currency: 'USD', event: 'FOMC Rate Decision',
          impact: 'HIGH',
          actual: fedActual,
          forecast: '',
          previous: fedPrev,
          isBetter: null,
          category: 'Forex',
        ));
      }

      if (events.isNotEmpty) {
        final watched = ['Consumer Price Index (CPI)', 'Non-Farm Payrolls (NFP)', 'FOMC Rate Decision'];
        for (final e in events) {
          if (!watched.contains(e.event)) continue;
          final id = e.event.hashCode & 0x7fffffff;
          try {
            final parts = e.time.split(' ');
            if (parts.length >= 2) {
              final dp = parts[0].split('-').map(int.parse).toList();
              final tp = parts[1].split(':').map(int.parse).toList();
              final ny = tz.getLocation('America/New_York');
              final dt = tz.TZDateTime(ny, dp[0], dp[1], dp[2], tp[0], tp[1]);
              final reminderTime = dt.subtract(const Duration(minutes: 30));
              _notif.scheduleReminder(id, '${e.event} in 30 min', 'High-impact USD event releasing soon.', reminderTime);
            }
          } catch (_) {}
          if (e.actual.isNotEmpty) {
            final prevSeen = _lastActual[e.event];
            if (prevSeen != e.actual) {
              _lastActual[e.event] = e.actual;
              if (prevSeen != null) {
                String verdict = 'Mixed vs prior reading';
                if (e.isBetter == true) verdict = 'Higher than prior reading';
                if (e.isBetter == false) verdict = 'Lower than prior reading';
                _notif.showNow(id + 1, '${e.event} released',
                    'Actual: ${e.actual} (prev: ${e.previous}) - $verdict. FRED has no consensus forecast, so this compares to the prior reading, not analyst estimates.');
              }
            }
          }
        }
        final other = SampleData.calendar.where((e) => !watched.contains(e.event)).toList();
        _calendar = [...events, ...other];
        _apiStatus['calendar'] = true;
        notifyListeners();
      }
    } catch (e) { print('Calendar: $e'); }
  }

  Future<void> _fetchCot() async {
    try {
      final list = <CotData>[];
      list.addAll(_parseCot(await _api.getForexCot(), 'Forex', {
        'EURO FX': 'EUR/USD', 'BRITISH POUND': 'GBP/USD',
        'JAPANESE YEN': 'USD/JPY', 'AUSTRALIAN DOLLAR': 'AUD/USD',
        'CANADIAN DOLLAR': 'USD/CAD', 'SWISS FRANC': 'USD/CHF',
        'NEW ZEALAND DOLLAR': 'NZD/USD', 'MEXICAN PESO': 'USD/MXN',
        'SOUTH AFRICAN RAND': 'USD/ZAR', 'BRAZILIAN REAL': 'USD/BRL',
        'INDIAN RUPEE': 'USD/INR',
      }));
      list.addAll(_parseCot(await _api.getCommodityCot(), 'Commodities', {
        'GOLD': 'XAU/USD', 'SILVER': 'XAG/USD',
        'WTI FINANCIAL CRUDE OIL': 'WTI OIL', 'WHEAT-SRW': 'WHEAT', 'CORN': 'CORN',
        'PALLADIUM': 'PALLADIUM', 'SOYBEAN': 'SOYBEANS', 'SUGAR': 'SUGAR',
        'COFFEE': 'COFFEE', 'COCOA': 'COCOA', 'OATS': 'OATS',
        'LEAN HOGS': 'LEAN HOGS', 'LIVE CATTLE': 'LIVE CATTLE',
        'ROUGH RICE': 'ROUGH RICE', 'LUMBER': 'LUMBER',
      }));
      list.addAll(_parseCot(await _api.getIndicesCot(), 'Indices', {
        'S&P 500': 'S&P 500', 'NASDAQ': 'NASDAQ', 'DOW JONES': 'DOW JONES', 'NIKKEI': 'NIKKEI',
      }));
      list.addAll(_parseCot(await _api.getStocksCot(), 'Stocks', {
        'S&P 500 STOCK INDEX': 'SPY ETF', 'NASDAQ-100 STOCK INDEX': 'QQQ ETF', 'RUSSELL 2000': 'IWM ETF',
      }));
      list.addAll(_parseCot(await _api.getCryptoCot(), 'Crypto', {
        'BITCOIN': 'BTC/USD', 'ETHER CASH SETTLED': 'ETH/USD',
      }));
      list.addAll(_parseCot(await _api.getFuturesCot(), 'Futures', {
        'WHEAT-SRW': 'WHEAT', 'CORN': 'CORN', 'SOYBEANS': 'SOYBEANS',
      }));
      if (list.isNotEmpty) {
        final cats  = ['Forex', 'Commodities', 'Indices'];
        final other = SampleData.cotData.where((c) => !cats.contains(c.category)).toList();
        _cotData = [...list, ...other];
        _apiStatus['cot'] = true;
        notifyListeners();
      }
    } catch (e) { print('COT: $e'); }
  }

  List<CotData> _parseCot(List<Map<String,dynamic>> raw, String category, Map<String,String> nameMap) {
    final result = <CotData>[];
    final seen   = <String>{};
    for (final item in raw) {
      try {
        final name = (item['market_and_exchange_names'] as String? ?? '').toUpperCase();
        if (name.contains('XRATE')) continue; // skip cross-rate contracts (e.g. EURO FX/BRITISH POUND XRATE)
        if (name.contains('MICRO') || name.contains('PAX') || name.contains('PERP') || name.contains('COINBASE') || name.contains('MINI') || name.contains('ICE FUTURES EUROPE') || name.contains('1ST LINE')) continue; // skip micro/crypto-collateralized variant contracts (e.g. PAX GOLD PERP, MICRO GOLD)
        String? pair;
        nameMap.forEach((k, v) { if (name.contains(k.toUpperCase()) && pair == null) pair = v; });
        if (pair == null || seen.contains(pair)) continue;
        seen.add(pair!);
        int pi(dynamic v) => int.tryParse(v?.toString().replaceAll(',', '') ?? '0') ?? 0;
        result.add(CotData(
          pair: pair!,
          nonCommercialLong:  pi(item['noncomm_positions_long_all']),
          nonCommercialShort: pi(item['noncomm_positions_short_all']),
          commercialLong:     pi(item['comm_positions_long_all']),
          commercialShort:    pi(item['comm_positions_short_all']),
          smallTraderLong:    pi(item['nonrept_positions_long_all']),
          smallTraderShort:   pi(item['nonrept_positions_short_all']),
          openInterest:       pi(item['open_interest_all']),
          weekEnding:         item['report_date_as_yyyy_mm_dd']?.toString() ?? '',
          category:           category,
        ));
      } catch (e) { print('COT parse: $e'); }
    }
    return result;
  }

  List<NewsItem> _parseFinnhub(List<Map<String,dynamic>> raw, String cat) {
    return raw.map((item) {
      final hl   = item['headline'] as String? ?? '';
      final src  = (item['source'] as String? ?? 'Unknown').toUpperCase();
      final url  = item['url']      as String? ?? '';
      final unix = item['datetime'] as int?    ?? 0;
      return NewsItem(
        source: src, title: hl,
        timeAgo: _ago(DateTime.fromMillisecondsSinceEpoch(unix * 1000)),
        sentiment: _sent(hl), pairs: _det(hl, cat), url: url, category: cat,
      );
    }).where((n) => n.title.isNotEmpty).toList();
  }

  List<NewsItem> _parseNewsApi(List<Map<String,dynamic>> raw, String cat) {
    return raw.map((item) {
      final t   = item['title']                       as String? ?? '';
      final src = (item['source']?['name'] as String? ?? 'Unknown').toUpperCase();
      final url = item['url']                         as String? ?? '';
      final pub = item['publishedAt']                 as String? ?? '';
      DateTime? dt; try { dt = DateTime.parse(pub); } catch (_) {}
      return NewsItem(
        source: src, title: t,
        timeAgo: dt != null ? _ago(dt) : 'recent',
        sentiment: _sent(t), pairs: _det(t, cat), url: url, category: cat,
      );
    }).where((n) => n.title.isNotEmpty && n.title != '[Removed]').toList();
  }

  List<NewsItem> _parseMedia(List<Map<String,dynamic>> raw, String cat) {
    return raw.map((item) {
      final t   = item['title']        as String? ?? '';
      final src = (item['source'] as String? ?? 'Unknown').toUpperCase();
      final url = item['url']          as String? ?? '';
      final pub = item['published_at'] as String? ?? '';
      DateTime? dt; try { dt = DateTime.parse(pub); } catch (_) {}
      return NewsItem(
        source: src, title: t,
        timeAgo: dt != null ? _ago(dt) : 'recent',
        sentiment: _sent(t), pairs: _det(t, cat), url: url, category: cat,
      );
    }).where((n) => n.title.isNotEmpty).toList();
  }

  String _ago(DateTime dt) {
    final d = DateTime.now().difference(dt);
    if (d.inMinutes < 1)  return 'just now';
    if (d.inMinutes < 60) return '${d.inMinutes}m ago';
    if (d.inHours   < 24) return '${d.inHours}h ago';
    return '${d.inDays}d ago';
  }
  String _sent(String t) {
    final s = t.toLowerCase();
    const bull = ['surge','rise','gain','bull','beat','jump','rally','soar','boost','high','strong','record','advance'];
    const bear = ['fall','drop','bear','decline','crash','plunge','slide','tumble','loss','weak','cut','recession'];
    if (bull.any((w) => s.contains(w))) return 'bullish';
    if (bear.any((w) => s.contains(w))) return 'bearish';
    return 'neutral';
  }

  List<String> _det(String t, String cat) {
    final s = t.toLowerCase();
    final p = <String>[];
    // Forex
    if (s.contains('euro')     || s.contains(' eur '))  p.add('EUR/USD');
    if (s.contains('pound')    || s.contains('sterling'))p.add('GBP/USD');
    if (s.contains('yen')      || s.contains('japan'))  p.add('USD/JPY');
    if (s.contains('aussie')   || s.contains('australian dollar')) p.add('AUD/USD');
    if (s.contains('loonie')   || s.contains('canadian dollar'))   p.add('USD/CAD');
    if (s.contains('swiss franc') || s.contains('franc')) p.add('USD/CHF');
    if (s.contains('kiwi')     || s.contains('new zealand')) p.add('NZD/USD');
    if (s.contains('turkish lira') || s.contains('lira')) p.add('USD/TRY');
    if (s.contains('rand')     || s.contains('south africa')) p.add('USD/ZAR');
    if (s.contains('peso')     || s.contains('mexican')) p.add('USD/MXN');
    if (s.contains('rupee')    || s.contains('india'))  p.add('USD/INR');
    if (s.contains('real')     || s.contains('brazil')) p.add('USD/BRL');
    if (s.contains('ruble')    || s.contains('russia')) p.add('USD/RUB');
    if (s.contains('yuan')     || s.contains('renminbi') || s.contains('china')) p.add('USD/CNH');
    if (s.contains('krona')    || s.contains('sweden'))  p.add('USD/SEK');
    if (s.contains('krone')    || s.contains('norway'))  p.add('USD/NOK');
    if (s.contains('zloty')    || s.contains('poland'))  p.add('USD/PLN');
    if (s.contains('rupiah')   || s.contains('indonesia')) p.add('USD/IDR');
    if (s.contains('won')      || s.contains('korea'))   p.add('USD/KRW');
    // Crypto
    if (s.contains('bitcoin')  || s.contains('btc'))    p.add('BTC/USD');
    if (s.contains('ethereum') || s.contains(' eth '))  p.add('ETH/USD');
    if (s.contains('binance')  || s.contains(' bnb '))  p.add('BNB/USD');
    if (s.contains('solana')   || s.contains(' sol '))  p.add('SOL/USD');
    if (s.contains('ripple')   || s.contains(' xrp '))  p.add('XRP/USD');
    if (s.contains('cardano')  || s.contains(' ada '))  p.add('ADA/USD');
    if (s.contains('dogecoin') || s.contains('doge'))   p.add('DOGE');
    if (s.contains('avalanche')|| s.contains('avax'))   p.add('AVAX');
    if (s.contains('chainlink')|| s.contains(' link '))  p.add('LINK');
    if (s.contains('polkadot') || s.contains(' dot '))  p.add('DOT');
    if (s.contains('polygon')  || s.contains('matic'))  p.add('MATIC');
    if (s.contains('litecoin') || s.contains(' ltc '))  p.add('LTC');
    if (s.contains('tron')     || s.contains(' trx '))  p.add('TRX');
    if (s.contains('shiba'))                            p.add('SHIB');
    if (s.contains('cosmos')   || s.contains('atom'))   p.add('ATOM');
    if (s.contains('uniswap')  || s.contains(' uni '))  p.add('UNI');
    if (s.contains('stellar')  || s.contains(' xlm '))  p.add('XLM');
    if (s.contains('filecoin') || s.contains(' fil '))  p.add('FIL');
    if (s.contains('aptos')    || s.contains(' apt '))  p.add('APT');
    if (s.contains('arbitrum') || s.contains(' arb '))  p.add('ARB');
    if (s.contains('optimism'))                         p.add('OP');
    if (s.contains('near protocol') || s.contains(' near ')) p.add('NEAR');
    if (s.contains('hedera')   || s.contains('hbar'))   p.add('HBAR');
    if (s.contains('vechain')  || s.contains(' vet '))  p.add('VET');
    if (s.contains('algorand') || s.contains('algo'))   p.add('ALGO');
    if (s.contains('sandbox'))                          p.add('SAND');
    if (s.contains('decentraland') || s.contains('mana')) p.add('MANA');
    if (s.contains('aave'))                             p.add('AAVE');
    // Commodities
    if (s.contains('gold')     || s.contains('xau'))    p.add('XAU/USD');
    if (s.contains('silver')   || s.contains('xag'))    p.add('XAG/USD');
    if (s.contains('platinum'))                         p.add('PLATINUM');
    if (s.contains('palladium'))                        p.add('PALLADIUM');
    if (s.contains('crude')    || (s.contains('oil') && !s.contains('brent'))) p.add('WTI OIL');
    if (s.contains('brent'))                            p.add('BRENT');
    if (s.contains('natural gas') || s.contains('nat gas')) p.add('NAT GAS');
    if (s.contains('copper'))                           p.add('COPPER');
    if (s.contains('wheat'))                            p.add('WHEAT');
    if (s.contains('corn'))                             p.add('CORN');
    if (s.contains('cotton'))                            p.add('COTTON');
    if (s.contains('soybean'))                          p.add('SOYBEANS');
    if (s.contains('sugar'))                            p.add('SUGAR');
    if (s.contains('coffee'))                           p.add('COFFEE');
    if (s.contains('cocoa'))                            p.add('COCOA');
    // Indices
    if (s.contains('s&p')      || s.contains('spx'))    p.add('S&P 500');
    if (s.contains('nasdaq'))                           p.add('NASDAQ');
    if (s.contains('dow jones')|| s.contains('dow '))   p.add('DOW JONES');
    if (s.contains('ftse'))                             p.add('FTSE 100');
    if (s.contains('dax'))                              p.add('DAX 40');
    if (s.contains('nikkei'))                           p.add('NIKKEI');
    if (s.contains('cac 40')   || s.contains('cac40'))  p.add('CAC 40');
    if (s.contains('hang seng'))                        p.add('HANG SENG');
    if (s.contains('asx'))                              p.add('ASX 200');
    if (s.contains('vix')      || s.contains('volatility index')) p.add('VIX');
    if (s.contains('kospi'))                            p.add('KOSPI');
    if (s.contains('sensex'))                           p.add('SENSEX');
    if (s.contains('bovespa'))                          p.add('BOVESPA');
    if (s.contains('tsx')      || s.contains('toronto')) p.add('TSX');
    if (s.contains('shanghai'))                         p.add('SHANGHAI');
    // Stocks
    if (s.contains('apple')    || s.contains('aapl'))   p.add('AAPL');
    if (s.contains('tesla')    || s.contains('tsla'))   p.add('TSLA');
    if (s.contains('nvidia')   || s.contains('nvda'))   p.add('NVDA');
    if (s.contains('google')   || s.contains('alphabet'))p.add('GOOGL');
    if (s.contains('microsoft')|| s.contains('msft'))   p.add('MSFT');
    if (s.contains('amazon'))                           p.add('AMZN');
    if (s.contains('meta')     || s.contains('facebook'))p.add('META');
    if (s.contains('netflix'))                          p.add('NFLX');
    if (s.contains('jpmorgan') || s.contains('jp morgan')) p.add('JPM');
    if (s.contains('alibaba'))                          p.add('BABA');
    if (s.contains('visa'))                             p.add('V');
    if (s.contains('mastercard'))                       p.add('MA');
    if (s.contains('johnson')) p.add('JNJ');
    if (s.contains('walmart')) p.add('WMT');
    if (s.contains('procter')) p.add('PG');
    if (s.contains('home depot')) p.add('HD');
    if (s.contains('disney'))  p.add('DIS');
    if (s.contains('bank of america')) p.add('BAC');
    if (s.contains('exxon'))   p.add('XOM');
    if (s.contains('coca-cola') || s.contains('coca cola')) p.add('KO');
    if (s.contains('pepsi'))   p.add('PEP');
    if (s.contains('costco'))  p.add('COST');
    if (s.contains('oracle'))  p.add('ORCL');
    if (s.contains('adobe'))   p.add('ADBE');
    if (s.contains('salesforce')) p.add('CRM');
    if (s.contains('intel'))   p.add('INTC');
    if (s.contains(' amd ')    || s.contains('advanced micro')) p.add('AMD');
    if (s.contains('cisco'))   p.add('CSCO');
    if (s.contains('pfizer'))  p.add('PFE');
    if (s.contains('nike'))    p.add('NKE');
    if (p.isEmpty) p.add(cat);
    return p;
  }

  ForexPair _makeYahoo(ForexPair p, Map<String,dynamic> d) {
    final price  = (d['price']     as num?)?.toDouble() ?? p.price;
    final change = (d['change']    as num?)?.toDouble() ?? 0.0;
    final chgPct = (d['changePct'] as num?)?.toDouble() ?? 0.0;
    final raw    = d['spark'] as List?;
    List<double> spark;
    if (raw != null && raw.isNotEmpty) {
      spark = raw.map((e) => (e as num).toDouble()).toList();
      if (spark.length > 10) spark = spark.sublist(spark.length - 10);
    } else {
      spark = [...p.spark.skip(1), price];
    }
    return ForexPair(
      pair: p.pair, flag: p.flag, price: price,
      change: change, changePct: chgPct, isUp: chgPct >= 0,
      spark: spark, category: p.category,
    );
  }

  ForexPair _jitter(ForexPair p) {
    final d  = (_rng.nextDouble() - 0.5) * 0.0003 * p.price;
    final np = p.price + d;
    return ForexPair(
      pair: p.pair, flag: p.flag, price: np,
      change: p.change + d,
      changePct: p.changePct + (_rng.nextDouble() - 0.5) * 0.01,
      isUp: d >= 0,
      spark: [...p.spark.skip(1), np],
      category: p.category,
    );
  }

  Future<void> refresh() async {
    _isLoading = true;
    notifyListeners();
    for (final p in _pairs) { _prevPrices[p.pair] = p.price; }
    await Future.wait([
      _fetchForex(), _fetchCrypto(), _fetchIndices(),
      _fetchCommodities(), _fetchFutures(),
      _fetchAllNews(), _fetchCalendar(), _fetchWorldEvents(),
    ]);
    _isLoading   = false;
    _lastUpdated = DateTime.now();
    notifyListeners();
  }

  Future<void> _fetchSentiment() async {
    try {
      final session = await _api.loginMyfxbook();
      if (session == null) { print('Sentiment: myfxbook login failed'); return; }
      final res = await _api.fetchMyfxbookSentiment(session);
      if (res.statusCode == 200) {
        final data = json.decode(res.body);
        final symbols = data['symbols'] as List? ?? [];
        final list = <SentimentData>[];
        for (final s in symbols) {
          final name = (s['name'] as String? ?? '').toUpperCase();
          final longPct = (s['longPercentage'] as num?)?.toDouble() ?? 50.0;
          final shortPct = (s['shortPercentage'] as num?)?.toDouble() ?? 50.0;
          String cat = 'Forex';
          if (['BTCUSD','ETHUSD','LTCUSD','XRPUSD'].contains(name)) cat = 'Crypto';
          else if (['XAUUSD','XAGUSD','USOIL','UKOIL'].contains(name)) cat = 'Commodities';
          else if (['SPX500','NAS100','US30','UK100','GER40','JPN225'].contains(name)) cat = 'Indices';
          list.add(SentimentData(pair: name, longPct: longPct, shortPct: shortPct, source: 'Myfxbook', category: cat));
        }
        if (list.isNotEmpty) {
          _liveSentiment = list;
          _apiStatus['sentiment'] = true;
          notifyListeners();
        }
      }
    } catch (e) { print('Sentiment: $e'); }
  }

  @override
  void dispose() {
    _priceTimer?.cancel();
    _newsTimer?.cancel();
    _worldTimer?.cancel();
    _cotTimer?.cancel();
    _calendarTimer?.cancel();
    _sentimentTimer?.cancel();
    _api.dispose();
    super.dispose();
  }
}












































