#!/usr/bin/env python3
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import sqlite3
from datetime import datetime, timedelta
import os
import json
import signal
import sys
import atexit

# --- تنظیمات مسیرهای صحیح ---
# مسیر اصلی پروژه
PROJECT_ROOT = '/opt/scripts/traefik-response-time'
# مسیر فایل‌های استاتیک (dashboard)
APP_ROOT_PATH = f'{PROJECT_ROOT}/dashboard'
# مسیر دیتابیس واقعی
DEFAULT_DB_PATH = f'{PROJECT_ROOT}/dbfile/traefik_performance.db'

app = Flask(__name__, static_folder=APP_ROOT_PATH, static_url_path='')
CORS(app, origins=["*"])

# استفاده از مسیر دیتابیس واقعی
DB_FILE = DEFAULT_DB_PATH
TRAEFIK_LOG_DIR = os.getenv('TRAEFIK_LOG_DIR', '/opt/docker/traefik/logs')

# فایل PID برای مدیریت
PID_FILE = '/tmp/traefik_api.pid'

def create_pid_file():
    """ایجاد فایل PID"""
    try:
        with open(PID_FILE, 'w') as f:
            f.write(str(os.getpid()))
        print(f"📝 فایل PID API ایجاد شد: {PID_FILE}")
    except Exception as e:
        print(f"❌ خطا در ایجاد فایل PID: {e}")

def cleanup():
    """تمیزکاری هنگام خروج"""
    try:
        if os.path.exists(PID_FILE):
            os.remove(PID_FILE)
            print(f"🧹 فایل PID API پاک شد: {PID_FILE}")
    except Exception as e:
        print(f"❌ خطا در پاک کردن فایل PID: {e}")

def signal_handler(signum, frame):
    """مدیریت سیگنال‌های خاتمه"""
    print(f"\n📩 دریافت سیگنال {signum}، خاتمه API...")
    sys.exit(0)

# ثبت هندلرها
signal.signal(signal.SIGINT, signal_handler)
signal.signal(signal.SIGTERM, signal_handler)
atexit.register(cleanup)

def get_db_connection():
    """ایجاد اتصال به دیتابیس با مدیریت خطا"""
    try:
        print(f"🔗 اتصال به دیتابیس: {DB_FILE}")
        
        # بررسی وجود دیتابیس
        if not os.path.exists(DB_FILE):
            print(f"❌ فایل دیتابیس وجود ندارد: {DB_FILE}")
            return None
        
        # بررسی سایز دیتابیس
        db_size = os.path.getsize(DB_FILE)
        print(f"📊 سایز دیتابیس: {db_size} bytes")
        
        conn = sqlite3.connect(DB_FILE)
        conn.row_factory = sqlite3.Row
        return conn
    except Exception as e:
        print(f"❌ خطا در اتصال به دیتابیس: {e}")
        return None

@app.route('/')
def serve_index():
    """سرویس دهی فایل index.html"""
    try:
        return send_from_directory(APP_ROOT_PATH, 'index.html')
    except Exception as e:
        files_in_root = os.listdir(APP_ROOT_PATH) if os.path.exists(APP_ROOT_PATH) else 'مسیر وجود ندارد'
        return f"""
        <html dir="rtl">
            <head><title>Traefik Dashboard - Error</title></head>
            <body>
                <h1>خطا در بارگذاری داشبورد</h1>
                <p>فایل index.html پیدا نشد.</p>
                <p>مسیر جستجو: {APP_ROOT_PATH}/index.html</p>
                <p>فایل‌های موجود در مسیر ({APP_ROOT_PATH}): {files_in_root}</p>
                <h3>API endpoints:</h3>
                <ul>
                    <li><a href="/api/health">/api/health</a></li>
                    <li><a href="/api/reports/today">/api/reports/today</a></li>
                    <li><a href="/api/reports/last-7days">/api/reports/last-7days</a></li>
                </ul>
            </body>
        </html>
        """, 404

@app.route('/<path:path>')
def serve_static(path):
    """سرویس دهی فایل‌های استاتیک"""
    try:
        return send_from_directory(APP_ROOT_PATH, path)
    except Exception as e:
        print(f"❌ خطا در سرویس دهی فایل {path}: {e}")
        return f"File not found: {path}", 404

@app.route('/api/health', methods=['GET'])
def health_check():
    """بررسی سلامت API"""
    try:
        conn = get_db_connection()
        if conn is None:
            return jsonify({
                'status': 'error',
                'message': 'خطا در اتصال به دیتابیس',
                'db_file': DB_FILE,
                'db_exists': os.path.exists(DB_FILE)
            }), 500
            
        cursor = conn.cursor()
        
        # بررسی وجود جدول‌ها
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='daily_reports'")
        table_exists = cursor.fetchone() is not None
        
        if not table_exists:
            return jsonify({
                'status': 'error',
                'message': 'جدول daily_reports در دیتابیس وجود ندارد',
                'db_file': DB_FILE
            }), 500
        
        cursor.execute('SELECT COUNT(*) FROM daily_reports')
        count = cursor.fetchone()[0]
        
        cursor.execute('SELECT MAX(report_date) as last_report FROM daily_reports')
        last_report_result = cursor.fetchone()
        last_report = last_report_result['last_report'] if last_report_result else None
        
        cursor.execute('SELECT MAX(updated_at) as last_update FROM daily_reports')
        last_update_result = cursor.fetchone()
        last_update = last_update_result['last_update'] if last_update_result else None
        
        # لیست تاریخ‌های موجود
        cursor.execute('SELECT report_date FROM daily_reports ORDER BY report_date DESC LIMIT 10')
        available_dates = [row['report_date'] for row in cursor.fetchall()]
        
        conn.close()
        
        health_data = {
            'status': 'healthy',
            'database_records': count,
            'last_report_date': last_report,
            'last_data_update': last_update,
            'available_dates': available_dates,
            'timestamp': datetime.now().isoformat(),
            'version': '1.2.0',
            'db_file': DB_FILE,
            'db_exists': True,
            'table_exists': table_exists,
            'api_pid': os.getpid()
        }
        
        return jsonify(health_data)
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e),
            'db_file': DB_FILE,
            'db_exists': os.path.exists(DB_FILE)
        }), 500

@app.route('/api/reports/today', methods=['GET'])
def get_today_report():
    """دریافت گزارش امروز"""
    try:
        today = datetime.now().strftime('%Y-%m-%d')
        conn = get_db_connection()
        if conn is None:
            return jsonify({'error': 'خطا در اتصال به دیتابیس'}), 500
        
        cursor = conn.cursor()
        
        # دریافت گزارش اصلی
        cursor.execute('''
            SELECT * FROM daily_reports 
            WHERE report_date = ? 
            ORDER BY updated_at DESC 
            LIMIT 1
        ''', (today,))
        
        report = cursor.fetchone()
        
        if not report:
            return jsonify({
                'error': 'گزارشی برای امروز یافت نشد',
                'date': today,
                'suggestion': 'بررسی کنید که مانیتورینگ در حال اجرا باشد'
            }), 404
        
        # دریافت داده‌های مرتبط
        result = {
            'summary': {
                'total_requests': report['filtered_requests'],
                'avg_response_time': report['avg_response_time'],
                'success_rate': report['success_rate'],
                'performance_status': report['performance_status'],
                'report_date': report['report_date'],
                'last_updated': report['updated_at']
            },
            'distribution': {},
            'status_codes': {},
            'request_paths': {},
            'time_series': []
        }
        
        # توزیع زمان پاسخ
        cursor.execute('SELECT time_range, request_count, percentage FROM response_time_distribution WHERE report_date = ?', (today,))
        distribution_data = cursor.fetchall()
        for row in distribution_data:
            result['distribution'][row['time_range']] = {
                'count': row['request_count'],
                'percentage': row['percentage']
            }
        
        # کدهای وضعیت
        cursor.execute('SELECT status_code, request_count FROM http_status_codes WHERE report_date = ?', (today,))
        status_data = cursor.fetchall()
        for row in status_data:
            result['status_codes'][row['status_code']] = row['request_count']
        
        # مسیرهای درخواست
        cursor.execute('SELECT path, request_count FROM request_paths WHERE report_date = ?', (today,))
        paths_data = cursor.fetchall()
        for row in paths_data:
            result['request_paths'][row['path']] = row['request_count']
        
        conn.close()
        
        print(f"✅ گزارش امروز ({today}) با موفقیت بازیابی شد")
        return jsonify(result)
        
    except Exception as e:
        print(f"❌ خطا در بازیابی گزارش امروز: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/reports/last-7days', methods=['GET'])
def get_last_7days_reports():
    """دریافت گزارشات 7 روز گذشته"""
    try:
        conn = get_db_connection()
        if conn is None:
            return jsonify({'error': 'خطا در اتصال به دیتابیس'}), 500
        
        cursor = conn.cursor()
        
        # تاریخ 7 روز گذشته
        end_date = datetime.now()
        start_date = end_date - timedelta(days=7)
        
        cursor.execute('''
            SELECT report_date, filtered_requests, avg_response_time, 
                   success_rate, performance_status, report_data_json, updated_at
            FROM daily_reports 
            WHERE report_date BETWEEN ? AND ?
            ORDER BY report_date DESC
        ''', (start_date.strftime('%Y-%m-%d'), end_date.strftime('%Y-%m-%d')))
        
        reports = cursor.fetchall()
        
        result = {
            'summary': {
                'total_requests': 0,
                'avg_response_time': 0,
                'success_rate': 0
            },
            'reports': [],
            'time_series': {
                'labels': [],
                'data': []
            }
        }
        
        total_requests = 0
        total_response_time = 0
        total_success_rate = 0
        report_count = len(reports)
        
        for report in reports:
            total_requests += report['filtered_requests']
            total_response_time += report['avg_response_time']
            total_success_rate += report['success_rate']
            
            result['reports'].append({
                'date': report['report_date'],
                'requests': report['filtered_requests'],
                'avg_response_time': report['avg_response_time'],
                'success_rate': report['success_rate'],
                'performance_status': report['performance_status'],
                'last_updated': report['updated_at']
            })
            
            result['time_series']['labels'].append(report['report_date'])
            result['time_series']['data'].append(report['avg_response_time'])
        
        if report_count > 0:
            result['summary']['total_requests'] = total_requests
            result['summary']['avg_response_time'] = round(total_response_time / report_count, 2)
            result['summary']['success_rate'] = round(total_success_rate / report_count, 2)
        
        conn.close()
        
        print(f"✅ گزارش 7 روز گذشته با {report_count} رکورد بازیابی شد")
        return jsonify(result)
        
    except Exception as e:
        print(f"❌ خطا در بازیابی گزارش 7 روز گذشته: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/reports/<date>', methods=['GET'])
def get_report_by_date(date):
    """دریافت گزارش برای تاریخ مشخص"""
    try:
        conn = get_db_connection()
        if conn is None:
            return jsonify({'error': 'خطا در اتصال به دیتابیس'}), 500
        
        cursor = conn.cursor()
        
        cursor.execute('SELECT * FROM daily_reports WHERE report_date = ?', (date,))
        report = cursor.fetchone()
        
        if not report:
            return jsonify({
                'error': 'گزارشی برای این تاریخ یافت نشد',
                'date': date,
                'suggestion': 'تاریخ را بررسی کنید یا از /api/health برای مشاهده تاریخ‌های موجود استفاده کنید'
            }), 404
        
        result = {
            'summary': {
                'total_requests': report['filtered_requests'],
                'avg_response_time': report['avg_response_time'],
                'success_rate': report['success_rate'],
                'performance_status': report['performance_status'],
                'report_date': report['report_date'],
                'last_updated': report['updated_at']
            }
        }

        # Parse the stored JSON blob so frontend receives the same
        # structure as `/api/reports/today` (distribution, status_codes, etc.).
        # If parsing fails, return empty structures to avoid frontend errors.
        try:
            parsed = json.loads(report['report_data_json']) if report['report_data_json'] else {}
        except Exception as e:
            print(f"❌ خطا در پارس کردن JSON ذخیره‌شده برای تاریخ {date}: {e}")
            parsed = {}

        # Merge known fields from the parsed JSON (defensive: use empty defaults)
        # The stored JSON uses nested structure: request_analysis.http_status.status_codes
        # and request_analysis.request_paths, so check those locations too.
        result['distribution'] = parsed.get('distribution', {})

        # status codes may be at top-level or nested under request_analysis.http_status
        status_codes = parsed.get('status_codes') or \
            (parsed.get('request_analysis', {}).get('http_status', {}).get('status_codes')) or {}
        result['status_codes'] = status_codes or {}

        # request paths may be nested under request_analysis.request_paths
        request_paths = parsed.get('request_paths') or parsed.get('request_analysis', {}).get('request_paths', {})
        result['request_paths'] = request_paths or {}

        # time_series is optional; try top-level or nested. If absent, build
        # a single-point time series from the stored report so the trend chart
        # can render when a single date is requested.
        ts = parsed.get('time_series') or parsed.get('time_series')
        if not ts or not ts.get('labels'):
            try:
                rpt_label = report.get('report_date') if report.get('report_date') else date
                rpt_value = report.get('avg_response_time') if report.get('avg_response_time') is not None else 0
                ts = {
                    'labels': [rpt_label],
                    'data': [rpt_value]
                }
            except Exception:
                ts = {'labels': [], 'data': []}

        result['time_series'] = ts
        # Keep the raw parsed JSON for debugging if needed
        result['detailed_data'] = parsed

        # If parsed JSON doesn't include status codes / request paths / distribution,
        # fall back to querying the dedicated tables (same as /api/reports/today).
        try:
            # status codes fallback
            if not result.get('status_codes'):
                cursor.execute('SELECT status_code, request_count FROM http_status_codes WHERE report_date = ?', (date,))
                rows = cursor.fetchall()
                sc = {}
                for row in rows:
                    sc[row['status_code']] = row['request_count']
                result['status_codes'] = sc

            # request paths fallback
            if not result.get('request_paths'):
                cursor.execute('SELECT path, request_count FROM request_paths WHERE report_date = ?', (date,))
                rows = cursor.fetchall()
                rp = {}
                for row in rows:
                    rp[row['path']] = row['request_count']
                result['request_paths'] = rp

            # distribution fallback
            if not result.get('distribution'):
                cursor.execute('SELECT time_range, request_count, percentage FROM response_time_distribution WHERE report_date = ?', (date,))
                rows = cursor.fetchall()
                dist = {}
                for row in rows:
                    dist[row['time_range']] = {
                        'count': row['request_count'],
                        'percentage': row['percentage']
                    }
                result['distribution'] = dist
        except Exception as e:
            print(f"⚠️ خطا در بازیابی جداول مکمل برای تاریخ {date}: {e}")

        # If time_series is empty or contains no labels, try to build a
        # multi-day series from nearby daily_reports (±3 days) so the frontend
        # can show a meaningful trend even when the detailed report lacks intra-day data.
        try:
            ts = result.get('time_series') or {}
            if not ts or not ts.get('labels'):
                # parse date and query daily_reports for a 7-day window centered on date
                try:
                    center = datetime.strptime(date, '%Y-%m-%d')
                    start = (center - timedelta(days=3)).strftime('%Y-%m-%d')
                    end = (center + timedelta(days=3)).strftime('%Y-%m-%d')
                except Exception:
                    # if parsing fails, fallback to asking for last-7days
                    start = None
                    end = None

                if start and end:
                    cursor = conn.cursor()
                    cursor.execute('''
                        SELECT report_date, avg_response_time FROM daily_reports
                        WHERE report_date BETWEEN ? AND ? ORDER BY report_date ASC
                    ''', (start, end))
                    rows = cursor.fetchall()
                    labels = []
                    data_points = []
                    for r in rows:
                        labels.append(r['report_date'])
                        # ensure numeric
                        try:
                            data_points.append(float(r['avg_response_time'] or 0))
                        except Exception:
                            data_points.append(0.0)

                    if labels:
                        result['time_series'] = {'labels': labels, 'data': data_points}
        except Exception as e:
            print(f"⚠️ خطا در ساخت time_series چندروزه برای تاریخ {date}: {e}")

        conn.close()
        
        print(f"✅ گزارش تاریخ {date} با موفقیت بازیابی شد")
        return jsonify(result)
        
    except Exception as e:
        print(f"❌ خطا در بازیابی گزارش تاریخ {date}: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/system/status', methods=['GET'])
def system_status():
    """وضعیت سیستم و سرویس‌ها"""
    try:
        # بررسی وضعیت مانیتورینگ
        monitor_pid = None
        monitor_running = False
        if os.path.exists('/tmp/traefik_monitor.pid'):
            with open('/tmp/traefik_monitor.pid', 'r') as f:
                monitor_pid = int(f.read().strip())
            try:
                os.kill(monitor_pid, 0)
                monitor_running = True
            except:
                monitor_running = False
        
        # اطلاعات سیستم
        status_data = {
            'api_status': 'running',
            'api_pid': os.getpid(),
            'monitor_status': 'running' if monitor_running else 'stopped',
            'monitor_pid': monitor_pid,
            'timestamp': datetime.now().isoformat(),
            'db_file': DB_FILE,
            'db_exists': os.path.exists(DB_FILE),
            'db_size': os.path.getsize(DB_FILE) if os.path.exists(DB_FILE) else 0
        }
        
        return jsonify(status_data)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/dates/available', methods=['GET'])
def get_available_dates():
    """دریافت لیست تاریخ‌های موجود"""
    try:
        conn = get_db_connection()
        if conn is None:
            return jsonify({'error': 'خطا در اتصال به دیتابیس'}), 500
        
        cursor = conn.cursor()
        cursor.execute('SELECT report_date FROM daily_reports ORDER BY report_date DESC')
        dates = [row['report_date'] for row in cursor.fetchall()]
        
        conn.close()
        
        return jsonify({
            'available_dates': dates,
            'count': len(dates)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # ایجاد فایل PID
    create_pid_file()
    
    port = int(os.getenv('PORT', 5000))
    host = os.getenv('HOST', '0.0.0.0')
    
    print("🚀 شروع API داشبورد Nimble...")
    print(f"📊 آدرس API: http://{host}:{port}")
    print(f"🗃️ مسیر دیتابیس: {DB_FILE}")
    print(f"📁 مسیر فایل‌های استاتیک: {APP_ROOT_PATH}")
    print(f"📝 PID: {os.getpid()}")
    
    # بررسی وجود دیتابیس
    if os.path.exists(DB_FILE):
        db_size = os.path.getsize(DB_FILE)
        print(f"✅ دیتابیس وجود دارد - سایز: {db_size} bytes")
        
        # بررسی محتوای دیتابیس
        try:
            conn = sqlite3.connect(DB_FILE)
            cursor = conn.cursor()
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
            tables = [row[0] for row in cursor.fetchall()]
            print(f"📋 جدول‌های دیتابیس: {tables}")
            
            cursor.execute('SELECT COUNT(*) FROM daily_reports')
            count = cursor.fetchone()[0]
            print(f"📊 تعداد گزارش‌ها: {count}")
            
            cursor.execute('SELECT MIN(report_date), MAX(report_date) FROM daily_reports')
            dates = cursor.fetchone()
            if dates[0] and dates[1]:
                print(f"📅 بازه تاریخ‌ها: {dates[0]} تا {dates[1]}")
            
            conn.close()
        except Exception as e:
            print(f"⚠️ خطا در بررسی دیتابیس: {e}")
    else:
        print("❌ دیتابیس وجود ندارد!")
    
    if os.path.exists(APP_ROOT_PATH):
        files = os.listdir(APP_ROOT_PATH)
        print(f"📄 فایل‌های موجود در dashboard: {files}")
        
        if 'index.html' in files:
            print("✅ index.html پیدا شد")
        else:
            print("❌ index.html پیدا نشد!")
    else:
        print(f"❌ مسیر {APP_ROOT_PATH} وجود ندارد!")
    
    print("\n📋 Endpoints موجود:")
    print(f"   GET /api/health - بررسی سلامت")
    print(f"   GET /api/reports/today - گزارش امروز")
    print(f"   GET /api/reports/last-7days - گزارش 7 روز گذشته")
    print(f"   GET /api/reports/YYYY-MM-DD - گزارش تاریخ مشخص")
    print(f"   GET /api/system/status - وضعیت سیستم")
    print(f"   GET /api/dates/available - تاریخ‌های موجود")
    
    app.run(debug=False, host=host, port=port)

