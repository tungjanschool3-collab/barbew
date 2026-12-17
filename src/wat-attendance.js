import { createClient } from '@supabase/supabase-js';

const timeFormat = new Intl.DateTimeFormat('th-TH', {
  timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short',
});

export function mountAttendance(anchor) {
  const url = 'https://ynllscjnxjnizdakjyee.supabase.co';
  const publicKey = 'sb_publishable_XklgSTil3DMhIhLDn5zMiA_cYwofptH';
  const section = document.createElement('section');
  section.className = 'attendance';
  section.innerHTML = `
    <h2>เช็กเวลาเข้าเรียนด้วยอีเมล</h2><p>สำหรับเช็กเวลาเข้าเรียนเท่านั้น ใช้บัญชีสมาชิกเดิมที่หน้า <a href="/club/">ส่งงาน</a></p><form data-join hidden><label>ชื่อ–นามสกุลนักเรียน<input required maxlength="100"></label><button>ลงทะเบียนเช็กเวลา</button></form>
    <form hidden>
      <label>ชื่อ–นามสกุลสำหรับสมัครสมาชิก<input name="name" maxlength="100" autocomplete="name"></label>
      <label>อีเมล<input name="email" type="email" required autocomplete="email"></label>
      <label>รหัสผ่าน<input name="password" type="password" required autocomplete="current-password"></label>
      <button type="submit" value="login">เข้าสู่ระบบ</button>
      <button type="submit" value="signup">สมัครสมาชิก</button>
    </form>
    <div class="actions" hidden>
      <button type="button" data-check hidden>เช็กเวลาเข้าเรียน</button>
      <button type="button" data-report hidden>ดูเวลาเข้าเรียนล่าสุด</button>
      <button type="button" data-logout>ออกจากระบบสมาชิก</button>
    </div>
    <p role="status"></p>
    <ul hidden aria-label="รายการเช็กเวลาเข้าเรียนล่าสุด"></ul>
  `;
  anchor.before(section);
  const form = section.querySelector('form:not([data-join])');
  const actions = section.querySelector('.actions');
  const status = section.querySelector('[role="status"]');
  const list = section.querySelector('ul');
  const check = section.querySelector('[data-check]');
  const report = section.querySelector('[data-report]');
  const logout = section.querySelector('[data-logout]');
  if (!url || !publicKey) {
    status.textContent = 'ระบบสมาชิกยังไม่ได้เชื่อมต่อ กรุณาติดต่อครู';
    return;
  }

  const client = createClient(url, publicKey, { auth: { storageKey: 'barbew-attendance' } });
  const join = section.querySelector('[data-join]');
  join.onsubmit = async event => {
    event.preventDefault();
    const student_name = join.querySelector('input').value.trim();
    if (!student_name) return;
    const version = sessionVersion;
    const { error } = await client.from('wat_members').insert({ user_id: activeUser, student_name });
    if (version !== sessionVersion) return;
    if (error && error.code !== '23505') {
      status.textContent = 'ลงทะเบียนไม่ได้ กรุณาลองอีกครั้ง';
      return;
    }
    await showSession((await client.auth.getSession()).data.session);
  };
  let activeUser = null;
  let sessionVersion = 0;
  async function showSession(session) {
    const version = ++sessionVersion;
    activeUser = session?.user?.id ?? null;
    join.hidden = true;
    join.reset();
    form.hidden = Boolean(activeUser);
    actions.hidden = !activeUser;
    check.hidden = report.hidden = list.hidden = true;
    list.replaceChildren();
    if (!activeUser) {
      status.textContent = 'เข้าสู่ระบบสมาชิกเพื่อเช็กเวลาเข้าเรียน';
      return;
    }
    status.textContent = 'กำลังตรวจสอบสิทธิ์สมาชิก';
    const { data, error } = await client.from('wat_admins')
      .select('user_id').eq('user_id', activeUser).maybeSingle();
    if (version !== sessionVersion) return;
    if (error) {
      status.textContent = 'ตรวจสอบสิทธิ์ไม่ได้ กรุณาลองเข้าสู่ระบบอีกครั้ง';
      return;
    }
    if (!data) {
      const member = await client.from('wat_members').select('student_name').eq('user_id', activeUser).maybeSingle();
      if (version !== sessionVersion) return;
      if (member.error) {
        status.textContent = 'ตรวจสอบสมาชิกไม่ได้ กรุณาลองอีกครั้ง';
        return;
      }
      if (!member.data) {
        join.hidden = false;
        join.querySelector('input').value = session.user.user_metadata.full_name || '';
        status.textContent = 'ยืนยันชื่อสำหรับลงทะเบียนเช็กเวลาครั้งแรก';
        return;
      }
      status.textContent = member.data.student_name + ' พร้อมเช็กเวลาเข้าเรียน';
    }
    check.hidden = Boolean(data);
    report.hidden = !data;
    if (data) status.textContent = 'โหมดผู้ดูแลเวลาเข้าเรียน';
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const fields = new FormData(form);
    const name = fields.get('name').trim();
    const credentials = { email: fields.get('email').trim(), password: fields.get('password') };
    const signingUp = event.submitter?.value === 'signup';
    if (signingUp && (!name || credentials.password.length < 8)) {
      status.textContent = 'กรุณากรอกชื่อและตั้งรหัสผ่านอย่างน้อย 8 ตัวอักษร';
      return;
    }
    const buttons = [...form.querySelectorAll('button')];
    buttons.forEach(button => { button.disabled = true; });
    try {
      const { data, error } = signingUp
        ? await client.auth.signUp({
          ...credentials,
          options: { data: { full_name: name }, emailRedirectTo: new URL('/wat/', location.origin).href },
        })
        : await client.auth.signInWithPassword(credentials);
      if (error) {
        status.textContent = signingUp ? 'สมัครสมาชิกไม่สำเร็จ กรุณาตรวจข้อมูลหรือลองใหม่' : 'เข้าสู่ระบบไม่ได้ กรุณาตรวจอีเมลและรหัสผ่าน';
      } else {
        form.reset();
        if (!data.session) status.textContent = 'กรุณาตรวจอีเมลเพื่อยืนยันบัญชี';
      }
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  });

  check.onclick = async () => {
    const version = sessionVersion;
    check.disabled = true;
    try {
      const { data, error } = await client.rpc('wat_check_in');
      if (version !== sessionVersion) return;
      status.textContent = error ? 'บันทึกเวลาไม่ได้ กรุณาลองใหม่' : 'บันทึกเวลาเข้าเรียน ' + timeFormat.format(new Date(data)) + ' น. (เวลาไทย)';
    } finally {
      check.disabled = false;
    }
  };

  report.onclick = async () => {
    const version = sessionVersion;
    report.disabled = true;
    try {
      const { data, error } = await client.from('wat_attendance')
        .select('student_name,checked_in_at').order('checked_in_at', { ascending: false }).limit(100);
      if (version !== sessionVersion) return;
      list.replaceChildren();
      list.hidden = !data?.length;
      for (const row of data ?? []) {
        const item = document.createElement('li');
        item.textContent = row.student_name + ' · ' + timeFormat.format(new Date(row.checked_in_at)) + ' น.';
        list.append(item);
      }
      status.textContent = error ? 'โหลดรายการไม่ได้ กรุณาลองใหม่' : data.length ? 'เวลาเข้าเรียน ' + data.length + ' รายการล่าสุด (เวลาไทย)' : 'ยังไม่มีรายการเช็กเวลาเข้าเรียน';
    } finally {
      report.disabled = false;
    }
  };

  logout.onclick = async () => {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) status.textContent = 'ออกจากระบบไม่ได้ กรุณาลองใหม่';
  };

  client.auth.onAuthStateChange((event, session) => {
    if (event === 'INITIAL_SESSION' || (session?.user?.id ?? null) !== activeUser) {
      setTimeout(() => void showSession(session), 0);
    }
  });
}
