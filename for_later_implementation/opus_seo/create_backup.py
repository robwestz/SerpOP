import shutil
import os
import datetime

base = r"C:\Users\robin\Downloads\opus_seo\seo-analyst-app"
backdir = os.path.join(os.path.dirname(base), 'backups')
os.makedirs(backdir, exist_ok=True)
stamp = datetime.datetime.now().strftime('%Y%m%d_%H%M%S')
zip_path = os.path.join(backdir, f'backup_{stamp}')
shutil.make_archive(zip_path, 'zip', base)
print('Created backup:', zip_path + '.zip')

