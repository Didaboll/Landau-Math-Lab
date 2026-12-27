from pathlib import Path
import re
root=Path(__file__).parent
s=(root/'index.html').read_text()
s=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>\n'+(root/m[1]).read_text()+'\n</style>',s)
s=re.sub(r'<script defer src="([^"]+)"></script>',lambda m:'<script defer>\n'+re.sub(r'</script',r'<\\/script',(root/m[1]).read_text(),flags=re.I)+'\n</script>',s)
# Inline defer scripts execute immediately; move these to bottom after DOM elements.
parts=re.findall(r'<script defer>.*?</script>',s,re.S)
s=re.sub(r'<script defer>.*?</script>','',s,flags=re.S)
s=s.replace('</body>', ''.join(x.replace('<script defer>','<script>') for x in parts)+'</body>')
(root.parent/'landau_math_lab_7_chapter.html').write_text(s)
print('Built standalone:',root.parent/'landau_math_lab_7_chapter.html')
