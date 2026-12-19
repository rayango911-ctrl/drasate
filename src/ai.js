const $ = id => document.getElementById(id);
const ov = document.createElement('div'); ov.className = 'ov'; ov.hidden = true; ov.style.overflow = 'auto';
ov.innerHTML = `<h1>أسئلة من صور الكتاب</h1>
<p>الصق مفتاح API مرة وحدة، واختر صور الصفحات، وحدد شو ياخذ منها.</p>
<input id="xk" type="password" placeholder="مفتاح API (sk-ant-...)" style="height:44px;border-radius:12px;border:1px solid #d9d2c6;padding:0 12px;font-size:15px;direction:ltr">
<label style="background:#fff;border:1px dashed #5e5a66;border-radius:12px;padding:14px;text-align:center">اختيار الصور<input id="xf" type="file" accept="image/*" multiple hidden></label>
<p id="xc"></p>
<label><input type="radio" name="xm" value="y" checked> المحدد بالأصفر فقط</label>
<label><input type="radio" name="xm" value="a"> كل الصفحة</label>
<button class="pri" id="xg">ولّد الأسئلة</button><p id="xs"></p>
<button class="sec" id="xr">حذف الأسئلة المضافة</button><button class="sec" id="xb">رجوع</button>`;
document.body.appendChild(ov);
const openBtn = document.createElement('button'); openBtn.className = 'sec'; openBtn.textContent = 'أضف أسئلة من صور كتابك';
$('menu').appendChild(openBtn);
try { $('xk').value = localStorage.getItem('nta_key') || ''; } catch (e) {}
openBtn.onclick = () => { $('menu').hidden = true; ov.hidden = false; };
$('xb').onclick = () => { ov.hidden = true; $('menu').hidden = false; };
$('xf').onchange = () => { $('xc').textContent = 'عدد الصور: ' + $('xf').files.length; };
$('xr').onclick = () => { try { localStorage.removeItem('ntq'); } catch (e) {} $('xs').textContent = 'انحذفت. بتظهر التغييرات لما تعيد فتح التطبيق.'; };

async function toB64(f) {
  const b = await createImageBitmap(f), r = Math.min(1, 1500 / Math.max(b.width, b.height));
  const c = document.createElement('canvas'); c.width = b.width * r; c.height = b.height * r;
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
$('xg').onclick = async () => {
  const st = $('xs'), key = $('xk').value.trim(), files = [...$('xf').files];
  if (!key) { st.textContent = 'الصق مفتاح API أول'; return; }
  if (!files.length) { st.textContent = 'اختر صورة وحدة على الأقل'; return; }
  try { localStorage.setItem('nta_key', key); } catch (e) {}
  const mode = document.querySelector('input[name=xm]:checked').value;
  const how = mode === 'y' ? 'خذ فقط النص المظلّل بالأصفر (highlight)، ولا تأخذ أي نص غير مظلّل.' : 'خذ كل نص الصفحة.';
  const prompt = 'هذه صور من كتاب التربية الوطنية والمدنية للامتحان الوطني الأردني. ' + how +
    ' اصنع منها أسئلة اختيار من متعدد، لكل سؤال جواب صحيح وجواب خاطئ مقنع بنفس صياغة الكتاب. السؤال قصير وبدون علامة استفهام. أعد JSON فقط بدون أي كلام ثاني: مصفوفة، كل عنصر مصفوفة من ثلاث نصوص [السؤال، الجواب الصحيح، الجواب الخاطئ]. لا تكرر الأسئلة.';
  let old = []; try { old = JSON.parse(localStorage.getItem('ntq') || '[]'); } catch (e) {}
  let added = 0;
  for (let n = 0; n < files.length; n += 3) {
    st.textContent = 'جاري التوليد... (' + Math.min(n + 3, files.length) + '/' + files.length + ')';
    try {
      const imgs = await Promise.all(files.slice(n, n + 3).map(toB64));
      const content = imgs.map(d => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: d } }));
      content.push({ type: 'text', text: prompt });
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 4000, messages: [{ role: 'user', content }] })
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data.error && data.error.message) || 'خطأ ' + res.status);
      const txt = data.content.map(c => c.text || '').join('');
      const arr = JSON.parse(txt.match(/\[[\s\S]*\]/)[0]);
      arr.forEach(a => {
        if (Array.isArray(a) && a.length >= 3 && a.slice(0, 3).every(x => typeof x === 'string' && x.trim()) && !old.some(o => o[0] + o[1] === a[0] + a[1])) {
          old.push([a[0].trim(), a[1].trim(), a[2].trim()]); added++;
        }
      });
    } catch (e) { st.textContent = 'صار خطأ: ' + e.message; return; }
  }
  try { localStorage.setItem('ntq', JSON.stringify(old)); } catch (e) {}
  st.textContent = 'انضافت ' + added + ' أسئلة. بتظهر لما تعيد فتح التطبيق.';
};
