# Builds the two standalone pages from the source files:
#   tracker.html  (personal tracker)  from src/
#   index.html    (Present portal)    from portal/ + src/core.js (portal/app-*.js are joined inside one function)
# Each page is a single self-contained file, so uploading just that file works.
r = lambda p: open(p, encoding='utf-8').read()

# personal tracker
css = r('src/style.css').replace('/*DARK*/', r('src/dark.css').rstrip('\n'))
js = r('src/core.js') + '\n' + r('src/app1.js') + '\n' + r('src/app2.js')
html = r('src/shell.html').replace('/*CSS*/', css).replace('/*JS*/', js.replace('</script', '<\\/script'))
open('tracker.html', 'w', encoding='utf-8').write(html)
print('tracker.html', len(html), 'bytes')

# portal
parts = ['portal/app-core.js', 'portal/app-student.js', 'portal/app-staff.js', 'portal/app-features.js', 'portal/app-routes.js', 'portal/app-events.js']
js = r('src/core.js') + '\n' + r('portal/data.js') + '\n(function () {\n\'use strict\';\n' + '\n'.join(r(p) for p in parts) + '\n})();\n'
html = r('portal/shell.html').split('\n', 1)[1]  # drop the template comment
html = html.replace('/*CSS*/', r('portal/portal.css')).replace('/*JS*/', js.replace('</script', '<\\/script'))
open('index.html', 'w', encoding='utf-8').write(html)
print('index.html', len(html), 'bytes')
