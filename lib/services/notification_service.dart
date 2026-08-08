import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/timezone.dart' as tz;
import 'package:timezone/data/latest.dart' as tzdata;

class NotificationService {
  static final NotificationService _instance = NotificationService._internal();
  factory NotificationService() => _instance;
  NotificationService._internal();

  final _plugin = FlutterLocalNotificationsPlugin();
  bool _initialized = false;

  Future<void> init() async {
    if (_initialized) return;
    tzdata.initializeTimeZones();
    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const settings = InitializationSettings(android: androidSettings);
    await _plugin.initialize(settings);

    final androidImpl = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
    try { await androidImpl?.requestNotificationsPermission(); } catch (_) {}
    try { await androidImpl?.requestExactAlarmsPermission(); } catch (_) {}

    _initialized = true;
  }

  NotificationDetails _details() {
    const android = AndroidNotificationDetails(
      'forexsnipe_events', 'Economic Events',
      channelDescription: 'CPI, NFP and FOMC reminders and results',
      importance: Importance.high, priority: Priority.high,
    );
    return const NotificationDetails(android: android);
  }

  Future<void> showNow(int id, String title, String body) async {
    await _plugin.show(id, title, body, _details());
  }

  Future<void> scheduleReminder(int id, String title, String body, DateTime scheduledTime) async {
    if (scheduledTime.isBefore(DateTime.now())) return;
    try {
      await _plugin.zonedSchedule(
        id, title, body,
        tz.TZDateTime.from(scheduledTime, tz.local),
        _details(),
        androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
        uiLocalNotificationDateInterpretation: UILocalNotificationDateInterpretation.absoluteTime,
      );
    } catch (e) { print('NotificationSchedule: $e'); }
  }

  Future<void> cancel(int id) async => _plugin.cancel(id);
}

