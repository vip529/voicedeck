import { sentences } from './join.ts'
import type { Copy } from './types.ts'

const list = new Intl.ListFormat('hi')
const join = (items: string[]): string => list.format(items)

export const hi: Copy = {
  entity: {
    applicant: 'आप', coApplicant: 'सह-आवेदक', spouse: 'जीवनसाथी', child: 'बच्चे', emergencyContact: 'आपातकालीन संपर्क', reference: 'परिचित',
    employer: 'कंपनी', landlord: 'मकान मालिक', company: 'कंपनी',
    student: 'बच्चे', father: 'पिता', mother: 'माँ', grandfather: 'दादाजी', grandmother: 'दादीजी',
    household: 'घर', doctor: 'डॉक्टर', school: 'स्कूल', bank: 'बैंक', other: 'इस',
  },
  attribute: {
    phone: { one: 'फ़ोन नंबर', many: 'फ़ोन नंबर' }, email: { one: 'ईमेल', many: 'ईमेल' }, address: { one: 'पता', many: 'पते' },
    fullName: { one: 'नाम', many: 'नाम' }, dateOfBirth: { one: 'जन्म तिथि', many: 'जन्म तिथियाँ' },
  },
  something: { one: 'जानकारी', many: 'जवाब' },
  join,
  reading: 'ठीक है। मैं आपके दस्तावेज़ पढ़ रही हूँ।',
  completed: ({ filled, total, byHand, empty, leftOut, questions }) => sentences(
    `${total} में से ${filled} खाने भर गए हैं।`,
    byHand > 0 && `${byHand} दस्तख़त और तारीख़ें आपको ही भरनी हैं।`,
    empty > 0 && `${empty} खाने हिसाब के हैं या शायद आप पर लागू नहीं होते, इसलिए खाली छोड़े हैं।`,
    leftOut > 0 && `${leftOut} टिक वाले खाने और सूचियाँ भी आप पर छोड़ती हूँ।`,
    questions === 0 ? 'मेरा कोई सवाल नहीं है।' : `मेरे ${questions} सवाल हैं।`,
  ),
  conflict: (who, what, count, value, document) =>
    `${who} के लिए मुझे ${count} अलग ${what} मिले। सबसे नया ${value} है, जो ${document} में है। क्या यही लिखूँ?`,
  missing: (label, form) => `${form} में ${label} के लिए क्या लिखूँ?`,
  answered: (count) => `हो गया, ${count} खानों में।`,
  wrote: (value, count) => `मैंने ${value} लिखा, ${count} खानों में।`,
  allAnswered: (skipped, byHand) => sentences(
    'यह मेरा आख़िरी सवाल था।',
    skipped > 0 && `आपने ${skipped} सवाल छोड़े हैं, जब चाहें पूछिए कि क्या बाक़ी है।`,
    byHand > 0 && `अब सिर्फ़ ${byHand} दस्तख़त और तारीख़ें बाक़ी हैं।`,
  ),
  preview: ({ changes, forms }) => `${forms} फ़ॉर्म में ${changes} खाने बदलेंगे।`,
  keptPurpose: (count) => `${count} मिलते-जुलते खाने वैसे ही रहेंगे, जैसा आपने कहा।`,
  keptVariant: (count) => `${count} खाने स्थायी पता माँगते हैं, इसलिए मैं उन्हें नहीं बदलूँगी।`,
  keptFinal: (count) => `${count} खाने पूरे हो चुके फ़ॉर्म में हैं, उन्हें मैं नहीं छेड़ूँगी।`,
  keptOther: (count) => `${count} और खाने वैसे ही रहेंगे।`,
  shallI: 'क्या मैं कर दूँ?',
  alreadySo: 'फ़ॉर्म में पहले से यही लिखा है, इसलिए कुछ बदलना नहीं है।',
  leftAlone: 'ठीक है, मैंने सब वैसा ही रहने दिया।',
  changed: (count) => `${count} खाने बदल दिए।`,
  notSaved: 'यह Box में सेव नहीं हो पाया, इसलिए मैंने पुरानी जानकारी वापस रख दी।',
  undone: (count) => `वापस कर दिया। ${count} खाने पहले जैसे हो गए।`,
  redone: (count) => `फिर से कर दिया, ${count} खानों में।`,
  nothingToUndo: 'वापस करने के लिए कुछ नहीं है।',
  allUndone: 'सब वापस कर दिया। सारे फ़ॉर्म फिर से ख़ाली हैं। भरने के लिए कहिए "फ़ॉर्म भर दो"।',
  shallIClear: 'क्या सारे जवाब मिटा दूँ?',
  clearing: 'ठीक है, सब मिटा रही हूँ।',
  startedOver: 'सारे फ़ॉर्म ख़ाली हैं। जब तैयार हों, कहिए "फ़ॉर्म भर दो"।',
  alreadyBlank: 'आपके फ़ॉर्म ख़ाली हैं। शुरू करने के लिए कहिए "फ़ॉर्म भर दो"।',
  youCanSay: 'माफ़ कीजिए, मैं अब भी नहीं समझी। आप कह सकते हैं "वापस करो", "सब वापस करो", "शुरू से करो", या "क्या बाक़ी है"।',
  typeIt: 'माफ़ कीजिए, मैं अब भी नहीं समझी। आप इसे नीचे लिख सकते हैं, या कहिए "छोड़ दो"।',
  nothingToRedo: 'दोबारा करने के लिए कुछ नहीं है।',
  skipped: 'ठीक है, वह खाना मैंने ख़ाली छोड़ दिया।',
  cancelled: 'ठीक है, मैंने कुछ नहीं बदला।',
  nothingPending: 'अभी मैं किसी जवाब का इंतज़ार नहीं कर रही। बताइए, क्या करना है?',
  arrived: (documents, { changes, forms }) => `नया ${join(documents)} आया है। ${forms} फ़ॉर्म के ${changes} खाने बदलेंगे।`,
  showing: (what) => `यह रहा ${what}।`,
  signature: (who) => (who === null ? 'यहाँ आपके दस्तख़त चाहिए।' : `यहाँ ${who} के दस्तख़त चाहिए।`),
  evidence: (count) => (count === 1 ? 'यह जानकारी यहाँ से आई है।' : `ये रहे ${count} दस्तावेज़, साथ-साथ।`),
  overview: 'ये रहे आपके सारे फ़ॉर्म।',
  remaining: (questions, byHand, forms) =>
    sentences(
      questions > 0 && `मेरे ${questions} सवाल बाक़ी हैं।`,
      byHand > 0 && `${forms} फ़ॉर्म में ${byHand} दस्तख़त और तारीख़ें बाक़ी हैं।`,
      questions === 0 && byHand === 0 && 'कुछ बाक़ी नहीं है। सारे खाने भर गए हैं।',
    ),
  sharePreview: ({ recipient, forms, everyForm, hidden, examples }) => {
    const sent = everyForm ? `सभी ${forms.length} फॉर्म` : `सिर्फ़ ${join(forms)}`
    const blacked = hidden === 0 ? '' : `, और उसमें ${hidden} खाने छिपाऊँगी${hidden > examples.length ? ', जैसे' : ':'} ${join(examples)}`
    return `${recipient} के लिए मैं ${sent} की कॉपी बनाऊँगी${blacked}। क्या बना दूँ?`
  },
  shareNothing: (recipient) => `${recipient} के काम की कोई जानकारी नहीं मिली। किस फॉर्म की कॉपी बनाऊँ?`,
  shareReady: (recipient) => `${recipient} की कॉपी Box में है। मैंने उसे दोबारा खोलकर जाँचा, छिपाई हुई जानकारी सच में हट चुकी है।`,
  shareBlocked: 'मैंने वह कॉपी रोक दी, क्योंकि उसमें छिपाई हुई जानकारी पढ़ी जा सकती थी। कुछ सेव नहीं हुआ।',
  finalised: (form) => `${form} पूरा हो गया। अब मैं इसे नहीं बदलूँगी।`,
  reopened: (form) => `${form} फिर से ड्राफ़्ट है।`,
  startFirst: 'मैंने अभी आपके दस्तावेज़ नहीं पढ़े हैं। कहिए: मेरे फ़ॉर्म भर दो।',
  notHeard: 'माफ़ कीजिए, मैं समझ नहीं पाई।',
  rate: 'ठीक है, अब ऐसे।',
  backTo: 'अब मेरे सवाल पर लौटते हैं।',
  outOfUsage: (when) => sentences('Claude की सीमा अभी पूरी हो गई है, इसलिए मैं पढ़ या सोच नहीं सकती।', when ? `यह ${when} फिर चलेगा।` : 'थोड़ी देर बाद फिर कोशिश कीजिए।', 'मैंने कुछ नहीं बदला।'),
  outOfMoney: 'VoiceDeck का बजट अभी ख़त्म हो गया है, इसलिए मैं नई बातें समझ नहीं सकती। फ़ॉर्म में जो भरा है, वह सब आप अब भी देख सकते हैं।',
  failed: 'कुछ गड़बड़ हो गई, और मैंने कुछ नहीं बदला। फिर से कोशिश कीजिए।',
}
