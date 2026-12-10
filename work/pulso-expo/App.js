import React, { useEffect, useRef, useState } from 'react';
import {
  Alert, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView,
  StatusBar, StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { currencies, defaults, defaultSession, formattedAmount, notification, planSession, platforms, scheduledLimit, sessionTiming } from './pulso';

const key = 'pulso-demo-expo/v1';
const logos = { Shopify: require('./assets/ShopifyLogo.png'), Stripe: require('./assets/StripeLogo.png') };
const mark = require('./assets/PulsoMark.png');
const tabs = ['Inicio', 'Plantillas', 'Historial', 'Ajustes'];
const modes = ['Banner', 'Bloqueo', 'Expandida'];
const testDelay = 5;
const initial = () => ({
  platform: 'Shopify',
  appearance: 'Oscuro',
  config: { ...defaultSession },
  basics: Object.fromEntries(platforms.map(name => [name, defaults(name)])),
  templates: [],
  history: [],
  session: null,
});
const palettes = {
  Oscuro: {
    bg: '#181521', surface: '#221e30', line: '#76679b', text: '#f5efff', sub: '#c4bad7',
    accent: '#d3c4ff', onAccent: '#231841', preview: '#3e3454', card: 'rgba(27, 24, 35, 0.77)',
    cardLine: '#756983', onCard: '#fff8ff', cardMuted: '#e1d7ec',
    error: '#ffb9c9',
  },
  Claro: {
    bg: '#fbf8ff', surface: '#f0eafa', line: '#9175c5', text: '#241a36', sub: '#605471',
    accent: '#553b9e', onAccent: '#fff9ff', preview: '#e5daf9', card: 'rgba(255, 253, 255, 0.82)',
    cardLine: '#d1c5e1', onCard: '#2a1c42', cardMuted: '#605471',
    error: '#9e2448',
  },
};

let notificationModule;

function getNotifications() {
  if (notificationModule) return notificationModule;
  const service = require('expo-notifications');
  service.setNotificationHandler({
    handleNotification: async item => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: Boolean(item.request.content.sound),
      shouldSetBadge: false,
    }),
  });
  notificationModule = service;
  return service;
}

async function ensureAndroidChannel(Notifications) {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Avisos de prueba',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
  } catch {}
}

async function localData() {
  return require('@react-native-async-storage/async-storage').default;
}

async function deadline(task, milliseconds, message) {
  let timer;
  try {
    return await Promise.race([
      task,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), milliseconds);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function discard(file) {
  if (!file) return;
  try { if (file.exists) file.delete(); } catch {}
}

function Action({ label: texto, accessibilityLabel: label, hint, accessibilityHint, selected, press, color, solid = false, disabled = false, style }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label ?? texto} accessibilityHint={accessibilityHint ?? hint}
      accessibilityState={{ disabled, selected: Boolean(selected) }} disabled={disabled} onPress={press}
      style={({ pressed }) => [styles.action, {
        borderColor: solid ? color.accent : color.line,
        backgroundColor: solid ? color.accent : color.surface,
        opacity: disabled ? 0.46 : pressed ? 0.77 : 1,
      }, style]}
    >
      <Text style={{ color: solid ? color.onAccent : color.text, fontSize: 14, fontWeight: '700' }}>
        {texto}
      </Text>
    </Pressable>
  );
}

function Segment({ options, value, change, color, label }) {
  return (
    <View accessibilityLabel={label} style={[styles.segment, { backgroundColor: color.surface, borderColor: color.line }]}>
      {options.map(option => (
        <Pressable
          key={option} accessibilityRole="radio" accessibilityLabel={`${label}: ${option}`}
          accessibilityState={{ checked: option === value, selected: option === value }}
          onPress={() => change(option)}
          style={[styles.segmentItem, option === value && { backgroundColor: color.accent }]}
        >
          <Text style={{ color: option === value ? color.onAccent : color.sub, fontWeight: '700', textAlign: 'center' }}>
            {option}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function Field({ label, value, change, color, keyboard = 'default', max = 80, multiline = false }) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: color.sub }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label} value={value} onChangeText={change} maxLength={max}
        keyboardType={keyboard} multiline={multiline} selectionColor={color.accent}
        style={[styles.input, { color: color.text, backgroundColor: color.surface, borderColor: color.line },
          multiline && { minHeight: 76, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

function time(value = Date.now(), withSeconds = false) {
  return new Date(value).toLocaleTimeString('es-ES', {
    hour: '2-digit', minute: '2-digit', ...(withSeconds && { second: '2-digit' }),
  });
}

function artwork(platform, template) {
  return template.image ? { uri: template.image } : logos[platform];
}

function updateSavedOrder(template) {
  return template.order === 'DEMO-1042' ? { ...template, order: '#1042' } : template;
}

function cleanTemplate(raw, platform) {
  const base = defaults(platform);
  const source = raw && typeof raw === 'object' ? raw : {};
  const out = { ...base };
  for (const field of Object.keys(base)) {
    if (field === 'sound' || field === 'favorite') { if (typeof source[field] === 'boolean') out[field] = source[field]; }
    else if (field === 'image') {
      if (source.image == null) out.image = null;
      else if (typeof source.image === 'string' && source.image.length <= 1_600_000) out.image = source.image;
    } else if (typeof source[field] === 'string') out[field] = source[field];
  }
  if (!currencies.includes(out.currency)) out.currency = base.currency;
  if (!['Fijo', 'Aleatorio'].includes(out.amountMode)) out.amountMode = base.amountMode;
  if (!['Antes', 'Después'].includes(out.position)) out.position = base.position;
  if (![',', '.'].includes(out.mark)) out.mark = base.mark;
  if (out.subtitle === 'Pedido de tienda' || out.subtitle === 'Pago de muestra') out.subtitle = '';
  return updateSavedOrder(out);
}

function cleanConfig(raw) {
  const base = { ...defaultSession };
  const source = raw && typeof raw === 'object' ? raw : {};
  const out = { ...base };
  for (const field of Object.keys(base)) if (typeof source[field] === 'string') out[field] = source[field];
  if (!['Sesión', 'Aviso único'].includes(out.kind)) out.kind = base.kind;
  if (!['Actual', 'Ambas'].includes(out.group)) out.group = base.group;
  if (!['Fijo', 'Aleatorio'].includes(out.cadence)) out.cadence = base.cadence;
  return out;
}

function sanitizeSaved(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  const base = initial();
  const appearance = Object.hasOwn(palettes, saved.appearance) ? saved.appearance : base.appearance;
  const platform = platforms.includes(saved.platform) ? saved.platform : base.platform;
  const basics = Object.fromEntries(platforms.map(name => [name, cleanTemplate(saved.basics?.[name], name)]));
  const templates = (Array.isArray(saved.templates) ? saved.templates : [])
    .filter(item => item && typeof item === 'object' && platforms.includes(item.platform))
    .slice(0, 200)
    .map((item, index) => ({
      ...cleanTemplate(item, item.platform),
      id: typeof item.id === 'string' && item.id ? item.id : `plantilla-${index}`,
      platform: item.platform,
    }));
  const history = (Array.isArray(saved.history) ? saved.history : [])
    .filter(item => item && typeof item === 'object' && typeof item.id === 'string' && platforms.includes(item.platform)
      && typeof item.title === 'string' && typeof item.amount === 'string' && typeof item.result === 'string'
      && Number.isFinite(item.date))
    .map(item => ({ ...item, title: item.title.replace(/^(?:Prueba|DEMO) · /, '') }))
    .sort((a, b) => b.date - a.date)
    .slice(0, 600);
  let session = null;
  if (saved.session && typeof saved.session === 'object' && Number.isFinite(saved.session.end)
    && Array.isArray(saved.session.ids)) {
    session = {
      end: saved.session.end,
      ids: saved.session.ids.filter(id => typeof id === 'string'),
      native: Boolean(saved.session.native),
    };
  }
  return { ...base, appearance, platform, basics, templates, history, session, config: cleanConfig(saved.config) };
}

function imageExtension(template) {
  if (!template.image) return 'png';
  const dataMime = template.image.match(/^data:image\/([a-z0-9.+-]+)[;,]/i)?.[1];
  const raw = dataMime || template.image.split('?')[0].split('.').pop() || 'jpg';
  const clean = raw.toLowerCase().replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '');
  return clean || 'jpg';
}

async function attachmentFile(platform, template, suffix) {
  const { File, Paths } = require('expo-file-system');
  const source = artwork(platform, template);
  const extension = imageExtension(template);
  const target = new File(Paths.cache, `pulso-${suffix}.${extension}`);
  try {
    if (source.uri?.startsWith('data:')) {
      await target.write(source.uri.split(',', 2)[1], { encoding: 'base64' });
    } else if (source.uri?.startsWith('file:')) {
      await new File(source.uri).copy(target);
    } else {
      const { Asset } = require('expo-asset');
      const local = await Asset.fromModule(source).downloadAsync();
      if (!local.localUri) throw new Error('No se pudo preparar la ilustración del aviso.');
      await new File(local.localUri).copy(target);
    }
    return target;
  } catch (error) {
    discard(target);
    throw error;
  }
}

function LockClock({ color }) {
  const [lockNow, setLockNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setLockNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const dateLabel = new Date(lockNow).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ color: color.onCard, fontSize: 15, fontWeight: '500' }}>{dateLabel}</Text>
      <Text style={[styles.clock, { color: color.onCard }]}>{time(lockNow)}</Text>
    </View>
  );
}

const Preview = React.memo(function Preview({ template, platform, mode, color }) {
  const content = notification(platform, template);
  const image = artwork(platform, template);
  const expanded = mode === 'Expandida';
  const imageLabel = template.image ? 'Ilustración del aviso' : `Logo de ${platform}`;
  return (
    <View style={[styles.canvas, { backgroundColor: color.preview }]}>
      {mode === 'Bloqueo' && <LockClock color={color} />}
      <View style={[styles.notice, { backgroundColor: color.card, borderColor: color.cardLine }]}>
        <View style={styles.noticeContent}>
          <Image source={image} style={styles.notificationIcon} resizeMode="cover"
            accessibilityLabel={imageLabel} />
          <View style={styles.noticeText}>
            <View style={styles.noticeHeader}>
              <Text style={[styles.sender, { color: color.onCard }]}>{platform}</Text>
              <Text style={[styles.noticeTime, { color: color.cardMuted }]}>ahora</Text>
            </View>
            <Text style={[styles.noticeBody, { color: color.onCard, fontWeight: '700' }]}>{content.title}</Text>
            {content.subtitle ? (
              <Text style={[styles.caption, { color: color.cardMuted }]} numberOfLines={1}>{content.subtitle}</Text>
            ) : null}
            <Text style={[styles.noticeBody, { color: color.onCard }]} numberOfLines={expanded ? undefined : 3}>
              {expanded ? content.body : content.summary}
            </Text>
          </View>
        </View>
        {expanded && (
          <Image source={image} style={styles.attachment}
            resizeMode={template.image ? 'cover' : 'contain'} accessibilityLabel={imageLabel} />
        )}
      </View>
    </View>
  );
});

const HistoryRow = React.memo(function HistoryRow({ item, color, now }) {
  return (
    <View style={[styles.listItem, { borderColor: color.line }]}>
      <Text style={[styles.rowTitle, { color: color.text }]}>{item.title}</Text>
      <Text style={[styles.caption, { color: color.sub }]}>{`${item.platform} · ${item.amount} · ${time(item.date)}`}</Text>
      <Text style={[styles.caption, { color: color.sub }]}>{item.result === 'Programado' && item.date <= now ? 'Hora prevista pasada' : item.result}</Text>
    </View>
  );
});

async function permitNotifications() {
  if (Platform.OS === 'web') return null;
  const Notifications = getNotifications();
  await ensureAndroidChannel(Notifications);
  if (Platform.OS !== 'ios') {
    const current = await deadline(Notifications.getPermissionsAsync(), 6000, 'No hemos podido consultar el permiso de notificaciones. Vuelve a intentarlo en unos segundos.');
    if (current.granted) return Notifications;
  }
  // On iOS this calls the system directly. iOS reuses the saved choice after the first request.
  const result = await deadline(
    Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }),
    45_000,
    'No hemos podido confirmar el permiso. Comprueba los ajustes de notificaciones en tu teléfono.',
  );
  if (!result.granted && result.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) {
    throw new Error(Platform.OS === 'android'
      ? 'Abre Ajustes → Aplicaciones → Expo Go → Notificaciones y actívalas.'
      : 'Abre Ajustes del iPhone → Apps → Expo Go → Notificaciones y activa Permitir notificaciones.');
  }
  return Notifications;
}

function Pulso() {
  const [data, setData] = useState(initial);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('Inicio');
  const [mode, setMode] = useState('Banner');
  const [sheet, setSheet] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [webNotice, setWebNotice] = useState(null);
  const [templateQuery, setTemplateQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [soloFavoritas, setSoloFavoritas] = useState(false);
  const gate = useRef(false);
  const pendingWrite = useRef(Promise.resolve());
  const observation = useRef(null);
  const saveBlocked = useRef(false);
  const webTimers = useRef([]);
  const color = palettes[data.appearance];
  const template = data.basics[data.platform];
  const configuration = data.config;
  const active = data.session && data.session.end > now ? data.session : null;
  let capacity;
  let timingError = '';
  if (sheet === 'programar' && configuration.kind === 'Sesión') {
    try { capacity = sessionTiming(configuration).capacity; }
    catch (error) { timingError = error?.message ?? 'Revisa la duración y los intervalos.'; }
  }
  let amountError = '';
  try { formattedAmount(template); } catch (error) { amountError = error?.message ?? 'Revisa el importe.'; }
  const visibleTemplates = data.templates.filter(item => {
    const query = templateQuery.trim().toLowerCase();
    return (!soloFavoritas || item.favorite === true)
      && (!query || item.name?.toLowerCase().includes(query) || item.platform.toLowerCase().includes(query));
  });
  const overCapacity = capacity !== undefined && Number(configuration.count) > capacity;
  const next = active && data.history.filter(item => active.ids.includes(item.id) && item.date > now).at(-1);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const storage = await localData();
        if (Platform.OS !== 'web') {
          try { await ensureAndroidChannel(getNotifications()); } catch {}
        }
        let value;
        try {
          value = await deadline(storage.getItem(key), 8000, 'Los ajustes locales tardaron demasiado.');
        } catch {
          value = await deadline(storage.getItem(key), 8000, 'Los ajustes locales tardaron demasiado.');
        }
        if (value && active) {
          let cleaned = null;
          try { cleaned = sanitizeSaved(JSON.parse(value)); } catch {}
          if (cleaned) {
            setData(cleaned);
          } else {
            try { await storage.setItem(`${key}/respaldo`, value); } catch {}
            if (active) setMessage('Los ajustes guardados no eran válidos. Se conservaron en una copia de seguridad y se abrieron los valores de muestra.');
          }
        }
      } catch {
        saveBlocked.current = true;
        if (active) setMessage('No se pudieron leer los ajustes guardados; se abrieron los valores de muestra y no se sobrescribirá lo guardado.');
      } finally {
        if (active) setReady(true);
      }
    })();
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      active = false;
      clearInterval(timer);
      observation.current?.stop();
      webTimers.current.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    try { getNotifications(); } catch {}
  }, []);

  useEffect(() => {
    if (!ready || saveBlocked.current) return;
    const snapshot = JSON.stringify(data);
    const timer = setTimeout(() => {
      pendingWrite.current = pendingWrite.current.catch(() => {})
        .then(localData)
        .then(storage => storage.setItem(key, snapshot))
        .catch(() => setMessage('No se pudieron guardar los cambios en el dispositivo.'));
    }, 250);
    return () => clearTimeout(timer);
  }, [data, ready]);

  function form(name, value) {
    setData(state => ({ ...state, basics: { ...state.basics, [state.platform]: { ...state.basics[state.platform], [name]: value } } }));
  }

  function config(name, value) {
    setData(state => ({ ...state, config: { ...state.config, [name]: value } }));
  }

  async function run(task, options = {}) {
    if (gate.current) return;
    gate.current = true;
    setBusy(true);
    setMessage(options.start ?? '');
    try { await task(); }
    catch (error) {
      const description = error?.message ?? 'No se pudo completar la operación.';
      setMessage(description);
      if (options.notification) console.warn('[Pulso aviso]', description);
    }
    finally { gate.current = false; setBusy(false); }
  }

  async function pickImage() {
    await run(async () => {
      const ImagePicker = require('expo-image-picker');
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        throw new Error('Permiso de fotos denegado. Actívalo en Ajustes para poder elegir una foto.');
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.55,
        base64: Platform.OS === 'web',
      });
      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset) throw new Error('No se recibió ninguna imagen.');
      if (Platform.OS !== 'web' && asset.uri && !asset.uri.startsWith('data:')) {
        try {
          const { File, Paths } = require('expo-file-system');
          const extension = imageExtension({ image: asset.uri });
          const target = new File(Paths.document, `pulso-foto-${Date.now()}.${extension}`);
          await new File(asset.uri).copy(target);
          form('image', target.uri);
          return;
        } catch {
          if (asset.base64) {
            form('image', `data:${asset.mimeType?.startsWith('image/') ? asset.mimeType : 'image/jpeg'};base64,${asset.base64}`);
            return;
          }
          throw new Error('No se pudo guardar la foto elegida.');
        }
      }
      const picture = asset.base64;
      if (!picture || picture.length > 1_500_000) throw new Error('Elige una imagen más pequeña.');
      const mime = asset.mimeType?.startsWith('image/') ? asset.mimeType : 'image/jpeg';
      form('image', `data:${mime};base64,` + picture);
    });
  }

  function watchTest(Notifications, id) {
    observation.current?.stop();
    let active = true;
    let timer;
    const subscription = Notifications.addNotificationReceivedListener(item => {
      if (item.request.identifier === id) confirm();
    });
    const observer = {
      stop() {
        active = false;
        clearTimeout(timer);
        subscription.remove();
      },
    };
    function confirm() {
      if (!active) return;
      observer.stop();
      setData(state => ({ ...state, history: state.history.map(item =>
        item.id === id ? { ...item, result: 'Visible en el centro de notificaciones' } : item) }));
      setMessage('Tu teléfono ha recibido el aviso de prueba.');
      console.info('[Pulso aviso] Recibido por iOS.');
    }
    observation.current = observer;
    timer = setTimeout(async () => {
      try {
        const [presented, pending] = await deadline(Promise.all([
          Notifications.getPresentedNotificationsAsync(),
          Notifications.getAllScheduledNotificationsAsync(),
        ]), 4500, 'No se confirmó la entrega.');
        if (!active) return;
        if (presented.some(item => item.request.identifier === id)) return confirm();
        const scheduled = pending.some(item => item.identifier === id);
        setMessage(scheduled
          ? 'El aviso todavía no ha llegado. Espera unos segundos o revisa el Centro de notificaciones.'
          : 'Tu teléfono aceptó el aviso. Si no lo has visto, mira el Centro de notificaciones y los permisos de esta app.');
        console.info(scheduled ? '[Pulso aviso] Sigue en cola.' : '[Pulso aviso] Entrega sin confirmar.');
      } catch {
        if (active) setMessage('Tu teléfono aceptó el aviso. Todavía no hemos podido comprobar su entrega.');
      } finally {
        observer.stop();
      }
    }, (testDelay + 3) * 1000);
  }

  async function schedule(test) {
    await run(async () => {
      if (!test && data.session?.end > Date.now()) throw new Error('Cancela la sesión activa antes de programar otra.');
      observation.current?.stop();
      observation.current = null;
      webTimers.current.forEach(clearTimeout);
      webTimers.current = [];
      setWebNotice(null);
      const sequence = test ? [{ delay: testDelay, platform: data.platform }] : planSession(configuration, data.platform);
      const entries = sequence.map(item => ({
        ...item,
        text: notification(item.platform, data.basics[item.platform], false),
      }));
      const Notifications = await permitNotifications();
      const native = Boolean(Notifications);
      setMessage(test ? 'Preparando la prueba…' : 'Preparando la programación…');
      const existing = native ? await deadline(
        Notifications.getAllScheduledNotificationsAsync(), 6000, 'No hemos podido consultar los avisos pendientes. Vuelve a intentarlo en unos segundos.',
      ) : [];
      if (native && test && existing.length >= 64) {
        throw new Error('iOS ya tiene 64 avisos pendientes (incluidos los de Expo Go). Cancela pendientes desde Inicio o Ajustes antes de la prueba.');
      }
      const available = scheduledLimit - existing.length;
      if (native && !test && entries.length > available) {
        throw new Error(available > 0 ? (available === 1 ? 'iOS tiene espacio para 1 aviso más.' : `iOS tiene espacio para ${available} avisos más.`) : 'Cancela avisos pendientes para hacer espacio en iOS.');
      }
      const batch = Date.now();
      let missingImage = false;
      const fileCache = new Map();
      const requests = await Promise.all(entries.map(async (item, index) => {
        const itemTemplate = data.basics[item.platform];
        const suffix = `${batch}-${index}`;
        let file;
        if (native && Platform.OS === 'ios') {
          if (!fileCache.has(item.platform)) {
            fileCache.set(item.platform, attachmentFile(item.platform, itemTemplate, `${batch}-${item.platform}`));
          }
          try {
            file = await deadline(fileCache.get(item.platform), 4500, 'La imagen tardó demasiado en cargarse.');
          } catch (error) {
            if (!missingImage) console.warn('[Pulso aviso] Adjunto no disponible.', error?.message);
            missingImage = true;
          }
        }
        return { ...item, itemTemplate, suffix, file };
      }));

      // Start the timers together once the permissions and attachments are ready.
      const start = Date.now();
      const results = await Promise.allSettled(requests.map(async ({ delay, platform, text, itemTemplate, suffix, file }) => {
        const id = native ? await Notifications.scheduleNotificationAsync({
          identifier: `pulso-${suffix}`,
          content: {
            title: text.title,
            subtitle: text.subtitle,
            body: text.body,
            threadIdentifier: `pulso-${batch}`,
            sound: itemTemplate.sound ? 'default' : false,
            ...(file ? { attachments: [{ identifier: 'pulso-logo', url: file.uri, type: null }] } : {}),
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: delay,
            ...(Platform.OS === 'android' ? { channelId: 'default' } : {}),
          },
        }) : `preview-${suffix}`;
        return { id, title: text.title, platform, amount: text.amount, date: start + delay * 1000,
          result: native ? 'Programado' : 'Simulación en navegador' };
      }));
      // iOS copies each attachment into its own storage once the request is accepted.
      for (const uniqueFile of new Set(requests.map(request => request.file).filter(Boolean))) discard(uniqueFile);
      if (!native) {
        for (const item of requests) {
          const snapshotTemplate = item.itemTemplate.amountMode === 'Aleatorio'
            ? { ...item.itemTemplate, amountMode: 'Fijo', amount: item.text.amount.replace(/^[^0-9]+/, '').replace(/[^0-9.,]+$/, '').trim() }
            : item.itemTemplate;
          const snapshot = {
            template: snapshotTemplate,
            platform: item.platform,
            at: start + item.delay * 1000,
          };
          const showTimer = setTimeout(() => {
            setWebNotice(snapshot);
            const hideTimer = setTimeout(() => setWebNotice(null), 8000);
            webTimers.current.push(hideTimer);
          }, item.delay * 1000);
          webTimers.current.push(showTimer);
        }
      }
      const queued = results.filter(result => result.status === 'fulfilled').map(result => result.value);
      const rejected = results.find(result => result.status === 'rejected');
      if (!queued.length) throw rejected.reason;
      if (rejected) {
        console.warn('[Pulso aviso] Programación parcial.', rejected.reason?.message);
      }
      setData(state => ({
        ...state,
        history: [...queued, ...state.history].sort((a, b) => b.date - a.date).slice(0, 600),
        session: test ? state.session : { end: queued.at(-1).date, ids: queued.map(item => item.id), native },
      }));
      setNow(Date.now());
      setSheet(null);
      if (test && native) {
        watchTest(Notifications, queued[0].id);
        setMessage(missingImage
          ? `Aviso sin imagen programado en ${testDelay} segundos.`
          : `Aviso programado en ${testDelay} segundos.`);
        console.info('[Pulso aviso] Solicitud aceptada por iOS.');
      } else {
        const count = queued.length === 1 ? '1 aviso' : `${queued.length} avisos`;
        const noImage = missingImage ? ' Algunos avisos van sin imagen porque no se pudo preparar el adjunto.' : '';
        const summary = (native
          ? `${count} en iOS. Primer aviso a las ${time(queued[0].date, true)}.`
          : `${count} en esta simulación del navegador: cada aviso aparecerá dentro de Pulso a su hora.`) + noImage;
        setMessage(test ? `Simulación en el navegador: el aviso aparecerá dentro de Pulso en ${testDelay} segundos.${noImage}` : rejected
          ? `iOS programó ${queued.length} de ${entries.length} avisos. Puedes cancelar los pendientes desde Inicio.`
          : summary);
      }
      if (native) {
        try {
          const Haptics = require('expo-haptics');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        } catch {}
      }
    }, { start: 'Comprobando permisos de notificación…', notification: true });
  }

  function cancelSession() {
    run(async () => {
      webTimers.current.forEach(clearTimeout);
      webTimers.current = [];
      setWebNotice(null);
      observation.current?.stop();
      observation.current = null;
      const known = data.session?.ids ?? [];
      const finishedAt = Date.now();
      let ids = [...known];
      if (Platform.OS !== 'web') {
        const Notifications = getNotifications();
        let pending = [];
        try {
          pending = await deadline(
            Notifications.getAllScheduledNotificationsAsync(),
            6000,
            'No se pudo consultar la cancelación. Vuelve a pulsar Cancelar pendientes.',
          );
        } catch {}
        ids = [...new Set([...known, ...pending.map(item => item.identifier).filter(id => id.startsWith('pulso-'))])];
        await deadline(
          Promise.all(ids.map(id => Notifications.cancelScheduledNotificationAsync(id))),
          6000,
          'No se pudo confirmar la cancelación. Vuelve a pulsar Cancelar pendientes.',
        );
      }
      setData(state => ({ ...state, session: null, history: state.history.map(item =>
        ids.includes(item.id) && item.date > finishedAt ? { ...item, result: 'Cancelado' } : item) }));
      setMessage(ids.length ? 'Avisos pendientes de Pulso cancelados.' : 'No había avisos pendientes de Pulso.');
    });
  }

  async function reconcileHistory() {
    await run(async () => {
      if (Platform.OS === 'web') throw new Error('En el navegador no hay avisos del sistema que comprobar.');
      const Notifications = getNotifications();
      const [pending, presented] = await deadline(Promise.all([
        Notifications.getAllScheduledNotificationsAsync(),
        Notifications.getPresentedNotificationsAsync(),
      ]), 6000, 'No se pudo consultar el estado en iOS.');
      const pendingIds = new Set(pending.map(item => item.identifier));
      const presentedIds = new Set(presented.map(item => item.request.identifier));
      const at = Date.now();
      setData(state => ({ ...state, history: state.history.map(item => {
        if (item.result !== 'Programado') return item;
        if (presentedIds.has(item.id)) return { ...item, result: 'Visible en el centro de notificaciones' };
        if (pendingIds.has(item.id)) return item;
        return { ...item, result: item.date <= at ? 'Hora pasada · entrega sin verificar' : 'Ya no figura como pendiente' };
      }) }));
      setMessage('Historial actualizado con los avisos del sistema.');
    });
  }

  function clearHistory() {
    setData(state => ({ ...state, history: state.history.filter(item => item.result === 'Programado' && item.date > Date.now()) }));
    setMessage('Historial limpio: se conservan los avisos programados.');
  }

  function removeTemplate(id, name) {
    const erase = () => {
      if (id === editingId) setEditingId(null);
      setData(state => ({ ...state, templates: state.templates.filter(item => item.id !== id) }));
    };
    if (Platform.OS === 'web') { erase(); return; }
    Alert.alert('Eliminar copia', `¿Eliminar «${name}»?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: erase },
    ]);
  }

  function saveCopy() {
    if (!template.name.trim()) return setMessage('Escribe un nombre antes de guardar.');
    const updating = editingId !== null && data.templates.some(item => item.id === editingId);
    if (!updating && data.templates.length >= 200) return setMessage('Has llegado al máximo de 200 plantillas guardadas. Elimina alguna antes de guardar otra.');
    setData(state => ({
      ...state,
      templates: updating && state.templates.some(item => item.id === editingId)
        ? state.templates.map(item => item.id === editingId
          ? { id: editingId, platform: state.platform, ...state.basics[state.platform], favorite: item.favorite === true } : item)
        : [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, platform: state.platform, ...state.basics[state.platform] }, ...state.templates],
    }));
    setEditingId(null);
    setSheet(null);
    setMessage(updating ? 'Plantilla actualizada.' : 'Plantilla guardada.');
    setTab('Plantillas');
  }

  const heading = label => <Text style={[styles.sectionTitle, { color: color.text }]}>{label}</Text>;
  const caption = value => <Text style={[styles.caption, { color: color.sub }]}>{value}</Text>;
  const input = (label, name, options = {}) => (
    <Field key={name} label={label} value={template[name]} change={value => form(name, value)} color={color} {...options} />
  );
  const setting = (label, name) => (
    <Field key={name} label={label} value={configuration[name]} change={value => config(name, value)}
      color={color} keyboard="number-pad" max={6} />
  );
  const messageBox = message ? (
    <Pressable accessibilityRole="button" accessibilityLabel={message + ' Cerrar mensaje'}
      onPress={() => setMessage('')} style={[styles.message, { borderColor: color.line, backgroundColor: color.surface }]}>
      <Text accessibilityLiveRegion="polite" style={[styles.caption, { color: color.text }]}>{message}</Text>
    </Pressable>
  ) : null;

  if (!ready) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
        <StatusBar barStyle={data.appearance === 'Oscuro' ? 'light-content' : 'dark-content'} />
        <View style={styles.page}>
          <Text accessibilityLiveRegion="polite" style={[styles.caption, { color: color.text }]}>Cargando Pulso Demo…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
      <StatusBar barStyle={data.appearance === 'Oscuro' ? 'light-content' : 'dark-content'} />
      {webNotice && (
        <View pointerEvents="none" style={styles.webBanner}>
          <Preview template={webNotice.template} platform={webNotice.platform} mode="Banner" color={color} />
        </View>
      )}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <View style={styles.masthead}>
            <Text accessibilityRole="header" style={[styles.display, { color: color.text }]}>{tab === 'Inicio' ? 'Pulso Demo' : tab}</Text>
            <Image source={mark} style={styles.brand} accessibilityIgnoresInvertColors />
          </View>
          {tab !== 'Inicio' && messageBox}
          {tab === 'Inicio' && <>
            <Segment label="Plataforma" options={platforms} value={data.platform}
              change={platform => { setEditingId(null); setData(value => ({ ...value, platform })); }} color={color} />
            {heading('Vista previa')}
            <Segment label="Formato" options={modes} value={mode} change={setMode} color={color} />
            <Preview template={template} platform={data.platform} mode={mode} color={color} />
            {amountError !== '' && <Text accessibilityLiveRegion="polite" style={[styles.caption, { color: color.error }]}>
              Revisa el importe: {amountError}
            </Text>}
            <View style={styles.buttonRow}>
              <Action label={busy ? 'Preparando…' : 'Enviar prueba'} press={() => schedule(true)} color={color}
                disabled={busy || !ready || amountError !== ''} style={styles.flexAction} />
              <Action label="Programar" press={() => { setMessage(''); setSheet('programar'); }} color={color}
                solid disabled={!ready || amountError !== ''} style={styles.flexAction} />
            </View>
            {messageBox}
            {active && <View style={[styles.panel, { backgroundColor: color.surface, borderColor: color.line }]}>
              {heading(Platform.OS === 'web' ? 'Simulación activa' : 'Programación activa')}
              {caption(`${active.ids.length} ${active.ids.length === 1 ? 'aviso programado' : 'avisos programados'} · hasta las ${time(active.end)}`)}
              {next && caption(`Próximo aviso a las ${time(next.date, true)}`)}
              <Action label={Platform.OS === 'web' ? 'Detener simulación' : 'Cancelar pendientes'} press={cancelSession} color={color} disabled={busy} />
            </View>}
            <View style={styles.editorHead}>
              {heading('Edición rápida')}
              <Pressable accessibilityRole="button" onPress={() => { setMessage(''); setSheet('editor'); }} style={styles.linkButton}>
                <Text style={{ color: color.accent, fontWeight: '700' }}>Editor avanzado</Text>
              </Pressable>
            </View>
            {template.amountMode === 'Fijo' && input('Importe fijo', 'amount', { keyboard: 'decimal-pad', max: 14 })}
          </>}
          {tab === 'Plantillas' && <>
            <Action label="Guardar la plantilla actual" press={saveCopy} color={color} solid />
            <Field label="Buscar plantillas" value={templateQuery} change={setTemplateQuery} color={color} max={40} />
            <Action label={soloFavoritas ? 'Todas' : 'Solo favoritas'} color={color} solid={soloFavoritas}
              press={() => setSoloFavoritas(value => !value)} />
            {platforms.map(platform => (
              <Pressable key={platform} accessibilityRole="button" style={[styles.listItem, { borderColor: color.line }]}
                onPress={() => { setEditingId(null); setData(state => ({ ...state, platform })); setTab('Inicio'); }}>
                <Text style={[styles.rowTitle, { color: color.text }]}>{data.basics[platform].name}</Text>
                {caption(`${platform} · Base`)}
              </Pressable>
            ))}
            {(templateQuery.trim() !== '' || soloFavoritas) && visibleTemplates.length === 0 && caption('Sin resultados para tu búsqueda.')}
            {visibleTemplates.map(({ id, platform, ...saved }) => (
              <View key={id} style={[styles.listItem, { borderColor: color.line }]}>
                <Text style={[styles.rowTitle, { color: color.text }]}>{saved.name}</Text>
                {caption(platform)}
                <View style={styles.buttonRow}>
                  <Action label="Usar" accessibilityLabel={`Usar plantilla ${saved.name} (${platform})`} color={color} press={() => {
                    setEditingId(id);
                    setData(state => ({ ...state, platform, basics: { ...state.basics, [platform]: saved } }));
                    setTab('Inicio');
                  }} />
                  <Action label="Eliminar copia" accessibilityLabel={`Eliminar copia de ${saved.name}`} color={color} press={() => removeTemplate(id, saved.name)} />
                </View>
                <View style={styles.buttonRow}>
                  <Action label="Duplicar" color={color} press={() => {
                    if (data.templates.length >= 200) return setMessage('Has llegado al máximo de 200 plantillas guardadas. Elimina alguna antes de guardar otra.');
                    setData(state => ({ ...state, templates: [
                      { ...saved, id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, platform, name: `Copia de ${saved.name}`.slice(0, 80), favorite: false },
                      ...state.templates,
                    ] }));
                  }} />
                  <Action label={saved.favorite === true ? 'Quitar favorita' : 'Favorita'}
                    accessibilityLabel={`${saved.favorite === true ? 'Quitar favorita' : 'Favorita'}: ${saved.name}`} color={color}
                    press={() => setData(state => ({ ...state, templates: state.templates.map(item =>
                      item.id === id ? { ...item, favorite: item.favorite !== true } : item) }))} />
                </View>
              </View>
            ))}
          </>}
          {tab === 'Historial' && <>
            <View style={styles.buttonRow}>
              <Action label="Actualizar" press={reconcileHistory} color={color} disabled={busy} style={styles.flexAction} />
              <Action label="Limpiar" press={clearHistory} color={color} disabled={busy || !data.history.length} style={styles.flexAction} />
            </View>
            {data.history.length ? data.history.map(item => (
              <HistoryRow key={item.id} item={item} color={color} now={now} />
            )) : <View style={[styles.panel, { backgroundColor: color.surface, borderColor: color.line }]}>
              {heading('Sin actividad')}
              {caption('Las pruebas y los avisos programados aparecerán aquí.')}
            </View>}
          </>}
          {tab === 'Ajustes' && <>
            {heading('Apariencia')}
            <Segment options={Object.keys(palettes)} value={data.appearance} color={color} label="Apariencia"
              change={appearance => setData(state => ({ ...state, appearance }))} />
            {heading('Notificaciones')}
            {Platform.OS !== 'web' && <Action color={color} label="Comprobar permiso" disabled={busy} press={() => run(async () => {
              const allowed = await permitNotifications();
              setMessage(allowed ? 'Las notificaciones de Expo Go están habilitadas.' : 'En el navegador la prueba se muestra dentro de Pulso.');
            })} />}
            {Platform.OS !== 'web' && <Action color={color} label="Abrir Ajustes del sistema" press={() => run(() => Linking.openSettings())} />}
            {Platform.OS !== 'web' && <Action color={color} label="Cancelar avisos pendientes de Pulso" press={cancelSession} disabled={busy} />}
            {caption(Platform.OS === 'web'
              ? 'En el navegador solo ves una simulación; no llegan notificaciones reales.'
              : 'En esta prueba, los avisos se envían desde Expo Go.')}
          </>}
        </ScrollView>
        <View style={[styles.tabbar, { borderColor: color.line, backgroundColor: color.bg }]}>
          {tabs.map(name => (
            <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }}
              style={styles.tab} onPress={() => { setTab(name); setMessage(''); }}>
              <Text style={{ color: tab === name ? color.accent : color.sub, fontWeight: tab === name ? '800' : '600', fontSize: 13 }}>
                {name}
              </Text>
            </Pressable>
          ))}
        </View>
      </KeyboardAvoidingView>
      <Modal visible={sheet !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { if (!busy) setSheet(null); }}>
        <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
              <View style={styles.editorHead}>
                {heading(sheet === 'editor' ? 'Editor avanzado' : 'Programar')}
                <Action label="Cerrar" press={() => setSheet(null)} color={color} disabled={busy} />
              </View>
              {sheet === 'editor' && messageBox}
              {sheet === 'editor' ? <>
                <Preview template={template} platform={data.platform} mode="Banner" color={color} />
                {amountError !== '' && <Text accessibilityLiveRegion="polite" style={[styles.caption, { color: color.error }]}>
                  Revisa el importe: {amountError}
                </Text>}
                {input('Nombre de la plantilla', 'name')}
                {input('Detalle del aviso', 'title')}
                {input('Información adicional', 'subtitle')}
                {input('Descripción', 'body', { multiline: true, max: 240 })}
                {data.platform === 'Shopify' ? <>
                  {input('Tienda', 'store')}{input('Pedido', 'order')}
                  {input('Artículos', 'items', { keyboard: 'number-pad', max: 3 })}
                </> : input('Concepto', 'concept')}
                {heading('Importe y moneda')}
                <Segment label="Tipo de importe" options={['Fijo', 'Aleatorio']} value={template.amountMode}
                  change={value => form('amountMode', value)} color={color} />
                {template.amountMode === 'Fijo' ? input('Importe fijo', 'amount', { keyboard: 'decimal-pad', max: 14 }) : <>
                  {input('Mínimo', 'min', { keyboard: 'decimal-pad', max: 14 })}
                  {input('Máximo', 'max', { keyboard: 'decimal-pad', max: 14 })}
                </>}
                <View style={styles.wrap}>
                  {currencies.map(code => <Action key={code} label={code} color={color}
                    solid={template.currency === code} selected={template.currency === code} press={() => form('currency', code)} />)}
                </View>
                {input('Símbolo opcional', 'symbol', { max: 9 })}
                {input('Decimales (0 a 4)', 'digits', { keyboard: 'number-pad', max: 1 })}
                <Segment label="Separador decimal" options={[',', '.']} value={template.mark}
                  change={value => form('mark', value)} color={color} />
                <Segment label="Posición del símbolo" options={['Antes', 'Después']} value={template.position}
                  change={value => form('position', value)} color={color} />
                <View style={styles.editorHead}>
                  {heading('Sonido del aviso')}
                  <Switch accessibilityLabel="Sonido del aviso" value={template.sound}
                    onValueChange={value => form('sound', value)} />
                </View>
                <View style={styles.buttonRow}>
                  <Action label="Elegir foto" press={pickImage} disabled={busy} color={color} />
                  {template.image && <Action label="Restaurar imagen" press={() => form('image', null)} color={color} />}
                </View>
                <Action label="Guardar como plantilla" press={saveCopy} color={color} solid />
              </> : <>
                <Segment options={['Aviso único', 'Sesión']} value={configuration.kind} label="Programación"
                  change={value => config('kind', value)} color={color} />
                {setting('Retraso en segundos', 'delay')}
                {configuration.kind === 'Sesión' && <>
                  <Segment options={['Actual', 'Ambas']} label="Plataformas" value={configuration.group}
                    change={value => config('group', value)} color={color} />
                  {setting('Duración en minutos', 'minutes')}
                  {setting('Número de avisos', 'count')}
                  <Segment options={['Fijo', 'Aleatorio']} label="Intervalo" value={configuration.cadence}
                    change={value => config('cadence', value)} color={color} />
                  {configuration.cadence === 'Fijo' ? setting('Intervalo en segundos', 'gap') : <>
                    {setting('Intervalo mínimo en segundos', 'minGap')}
                    {setting('Intervalo máximo en segundos', 'maxGap')}
                  </>}
                  {capacity !== undefined && <Text accessibilityLiveRegion="polite"
                    style={[styles.caption, { color: overCapacity ? color.error : color.sub }]}>
                    {`${overCapacity ? 'Excede la capacidad: ' : ''}${capacity === 1 ? 'Con esta duración e intervalo cabe 1 aviso.' : `Con esta duración e intervalo caben ${capacity} avisos.`}`}
                  </Text>}
                  {timingError !== '' && <Text accessibilityLiveRegion="polite" style={[styles.caption, { color: color.error }]}>
                    {timingError}
                  </Text>}
                  {overCapacity && <Action label={capacity === 1 ? 'Usar 1 aviso' : `Usar ${capacity} avisos`}
                    press={() => config('count', String(capacity))} color={color} disabled={busy} />}
                </>}
                <Action label={busy ? 'Programando…' : configuration.kind === 'Sesión' ? 'Empezar sesión' : 'Programar aviso'}
                  color={color} solid press={() => schedule(false)} disabled={busy || !ready || overCapacity || timingError !== ''} />
                {messageBox}
              </>}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><Pulso /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  webBanner: { position: 'absolute', top: 10, left: 12, right: 12, zIndex: 10, maxWidth: 560, width: '100%', alignSelf: 'center' },
  page: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32, gap: 13, width: '100%', maxWidth: 560, alignSelf: 'center' },
  masthead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 12 },
  display: { fontSize: 36, letterSpacing: -1.1, fontWeight: '800', flexShrink: 1 },
  brand: { width: 43, height: 43, borderRadius: 11 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  segment: { flexDirection: 'row', borderWidth: 1, padding: 3, borderRadius: 13, gap: 3 },
  segmentItem: { flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 6, borderRadius: 9 },
  canvas: { padding: 8, borderRadius: 22, gap: 8 },
  clock: { fontSize: 34, fontWeight: '700', textAlign: 'center', fontVariant: ['tabular-nums'] },
  notice: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 11, gap: 10 },
  noticeContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  notificationIcon: { width: 38, height: 38, borderRadius: 19 },
  noticeText: { flex: 1, minWidth: 0, gap: 2 },
  noticeHeader: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  sender: { flex: 1, fontSize: 17, fontWeight: '700' },
  noticeTime: { fontSize: 13 },
  noticeBody: { fontSize: 16 },
  attachment: { width: '100%', height: 158, borderRadius: 9 },
  caption: { fontSize: 13 },
  action: { borderWidth: 1, borderRadius: 11, minHeight: 45, paddingVertical: 9, paddingHorizontal: 13, justifyContent: 'center', alignItems: 'center' },
  buttonRow: { flexDirection: 'row', gap: 9, alignItems: 'stretch' },
  flexAction: { flex: 1 },
  wrap: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  field: { gap: 5 },
  fieldLabel: { fontSize: 13, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 11, paddingVertical: 10, paddingHorizontal: 12, minHeight: 44, fontSize: 16 },
  editorHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9, marginTop: 4 },
  linkButton: { minHeight: 44, justifyContent: 'center' },
  tabbar: { flexDirection: 'row', borderTopWidth: 1, paddingHorizontal: 7 },
  tab: { flex: 1, alignItems: 'center', minHeight: 49, justifyContent: 'center' },
  message: { borderWidth: 1, padding: 11, borderRadius: 12 },
  panel: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 10 },
  listItem: { borderBottomWidth: 1, paddingVertical: 10, gap: 6 },
  rowTitle: { fontWeight: '700', fontSize: 16 },
});
