import en from './en.json';
import hi from './hi.json';
import pa from './pa.json';
import te from './te.json';
import ta from './ta.json';
import mr from './mr.json';
import gu from './gu.json';
import kn from './kn.json';

export const LANGUAGES = [
  { code: 'en', label: 'English', speechLang: 'en-IN' },
  { code: 'hi', label: 'हिंदी (Hindi)', speechLang: 'hi-IN' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)', speechLang: 'pa-IN' },
  { code: 'te', label: 'తెలుగు (Telugu)', speechLang: 'te-IN' },
  { code: 'ta', label: 'தமிழ் (Tamil)', speechLang: 'ta-IN' },
  { code: 'mr', label: 'मराठी (Marathi)', speechLang: 'mr-IN' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)', speechLang: 'gu-IN' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)', speechLang: 'kn-IN' },
];

export const TRANSLATIONS = { en, hi, pa, te, ta, mr, gu, kn };

const CROP_NAMES = {
  rice: { en: 'Rice', hi: 'धान (चावल)', pa: 'ਝੋਨਾ (ਚਾਵਲ)', te: 'వరి', ta: 'நெல்', mr: 'भात (तांदूळ)', gu: 'ડાંગર (ચોખા)', kn: 'ಭತ್ತ (ಅಕ್ಕಿ)' },
  maize: { en: 'Maize', hi: 'मक्का', pa: 'ਮੱਕੀ', te: 'మొక్కజొన్న', ta: 'மக்காச்சோளம்', mr: 'मका', gu: 'મકાઈ', kn: 'ಮೆಕ್ಕೆಜೋಳ' },
  chickpea: { en: 'Chickpea', hi: 'चना', pa: 'ਛੋਲੇ', te: 'శనగలు', ta: 'கொண்டைக்கடலை', mr: 'हरभरा', gu: 'ચણા', kn: 'ಕಡಲೆ' },
  kidneybeans: { en: 'Kidney Beans', hi: 'राजमा', pa: 'ਰਾਜਮਾਂਹ', te: 'రాజ్మా', ta: 'ராஜ்மா', mr: 'राजमा', gu: 'રાજમા', kn: 'ರಾಜ್ಮಾ' },
  pigeonpeas: { en: 'Pigeon Peas', hi: 'अरहर (तूर)', pa: 'ਅਰਹਰ', te: 'కందులు', ta: 'துவரை', mr: 'तूर', gu: 'તુવેર', kn: 'ತೊಗರಿ' },
  mothbeans: { en: 'Moth Beans', hi: 'मोठ', pa: 'ਮੋਠ', te: 'మొత్ బీన్స్', ta: 'நரிப்பயறு', mr: 'मटकी', gu: 'મઠ', kn: 'ಮಟ್ಕಿ' },
  mungbean: { en: 'Mung Bean', hi: 'मूंग', pa: 'ਮੂੰਗੀ', te: 'పెసలు', ta: 'பாசிப்பயறு', mr: 'मूग', gu: 'મગ', kn: 'ಹೆಸರುಕಾಳು' },
  blackgram: { en: 'Black Gram', hi: 'उड़द', pa: 'ਮਾਂਹ (ਉੜਦ)', te: 'మినుములు', ta: 'உளுந்து', mr: 'उडीद', gu: 'અડદ', kn: 'ಉದ್ದಿನ ಕಾಳು' },
  lentil: { en: 'Lentil', hi: 'मसूर', pa: 'ਮਸਰ', te: 'మసూర్ పప్పు', ta: 'மசூர் பருப்பு', mr: 'मसूर', gu: 'મસૂર', kn: 'ಮಸೂರ್ ಬೇಳೆ' },
  pomegranate: { en: 'Pomegranate', hi: 'अनार', pa: 'ਅਨਾਰ', te: 'దానిమ్మ', ta: 'மாதுளை', mr: 'डाळिंब', gu: 'દાડમ', kn: 'ದಾಳಿಂಬೆ' },
  banana: { en: 'Banana', hi: 'केला', pa: 'ਕੇਲਾ', te: 'అరటి', ta: 'வாழை', mr: 'केळी', gu: 'કેળા', kn: 'ಬಾಳೆಹಣ್ಣು' },
  mango: { en: 'Mango', hi: 'आम', pa: 'ਅੰਬ', te: 'మామిడి', ta: 'மாம்பழம்', mr: 'आंबा', gu: 'કેરી', kn: 'ಮಾವು' },
  grapes: { en: 'Grapes', hi: 'अंगूर', pa: 'ਅੰਗੂਰ', te: 'ద్రాక్ష', ta: 'திராட்சை', mr: 'द्राक्षे', gu: 'દ્રાક્ષ', kn: 'ದ್ರಾಕ್ಷಿ' },
  watermelon: { en: 'Watermelon', hi: 'तरबूज', pa: 'ਤਰਬੂਜ਼', te: 'పుచ్చకాయ', ta: 'தர்பூசணி', mr: 'कलिंगड', gu: 'તરબૂચ', kn: 'ಕಲ್ಲಂಗಡಿ' },
  muskmelon: { en: 'Muskmelon', hi: 'खरबूजा', pa: 'ਖਰਬੂਜਾ', te: 'కర్బూజా', ta: 'முலாம்பழம்', mr: 'खरबूज', gu: 'ટેટી', kn: 'ಕರಬೂಜ' },
  apple: { en: 'Apple', hi: 'सेब', pa: 'ਸੇਬ', te: 'యాపిల్', ta: 'ஆப்பிள்', mr: 'सफरचंद', gu: 'સફરજન', kn: 'ಸೇಬು' },
  orange: { en: 'Orange', hi: 'संतरा', pa: 'ਸੰਤਰਾ', te: 'నారింజ', ta: 'ஆரஞ்சு', mr: 'संत्रे', gu: 'સંતરા', kn: 'ಕಿತ್ತಳೆ' },
  papaya: { en: 'Papaya', hi: 'पपीता', pa: 'ਪਪੀਤਾ', te: 'బొప్పాయి', ta: 'பப்பாளி', mr: 'पपई', gu: 'પપૈયું', kn: 'ಪಪ್ಪಾಯಿ' },
  coconut: { en: 'Coconut', hi: 'नारियल', pa: 'ਨਾਰੀਅਲ', te: 'కొబ్బరి', ta: 'தேங்காய்', mr: 'नारळ', gu: 'નાળિયેર', kn: 'ತೆಂಗು' },
  cotton: { en: 'Cotton', hi: 'कपास', pa: 'ਕਪਾਹ (ਨਰਮਾ)', te: 'పత్తి', ta: 'பருத்தி', mr: 'कापूस', gu: 'કપાસ', kn: 'ಹತ್ತಿ' },
  jute: { en: 'Jute', hi: 'जूट', pa: 'ਜੂਟ', te: 'జనపనార', ta: 'சணல்', mr: 'ताग', gu: 'શણ', kn: 'ಸೆಣಬು' },
  coffee: { en: 'Coffee', hi: 'कॉफ़ी', pa: 'ਕਾਫ਼ੀ', te: 'కాఫీ', ta: 'காபி', mr: 'कॉफी', gu: 'કોફી', kn: 'ಕಾಫಿ' },
};

const FEATURE_LABELS = {
  N: { en: 'Nitrogen (N)', hi: 'नाइट्रोजन (N)', pa: 'ਨਾਈਟ੍ਰੋਜਨ (N)', te: 'నైట్రోజన్ (N)', ta: 'நைட்ரஜன் (N)', mr: 'नायट्रोजन (N)', gu: 'નાઇટ્રોજન (N)', kn: 'ಸಾರಜನಕ (N)' },
  P: { en: 'Phosphorus (P)', hi: 'फास्फोरस (P)', pa: 'ਫਾਸਫੋਰਸ (P)', te: 'భాస్వరం (P)', ta: 'பாஸ்பரஸ் (P)', mr: 'फॉस्फरस (P)', gu: 'ફોસ્ફરસ (P)', kn: 'ರಂಜಕ (P)' },
  K: { en: 'Potassium (K)', hi: 'पोटेशियम (K)', pa: 'ਪੋਟਾਸ਼ੀਅਮ (K)', te: 'పొటాషియం (K)', ta: 'பொட்டாசியம் (K)', mr: 'पोटॅशियम (K)', gu: 'પોટેશિયમ (K)', kn: 'ಪೊಟ್ಯಾಸಿಯಮ್ (K)' },
  ph: { en: 'Soil pH', hi: 'मिट्टी pH', pa: 'ਮਿੱਟੀ pH', te: 'నేల pH', ta: 'மண் pH', mr: 'माती pH', gu: 'જમીન pH', kn: 'ಮಣ್ಣಿನ pH' },
  temperature: { en: 'Temperature', hi: 'तापमान', pa: 'ਤਾਪਮਾਨ', te: 'ఉష్ణోగ్రత', ta: 'வெப்பநிலை', mr: 'तापमान', gu: 'તાપમાન', kn: 'ತಾಪಮಾನ' },
  humidity: { en: 'Humidity', hi: 'आर्द्रता', pa: 'ਨਮੀ', te: 'తేమ', ta: 'ஈரப்பதம்', mr: 'आर्द्रता', gu: 'ભેજ', kn: 'ತೇವಾಂಶ' },
  rainfall: { en: 'Rainfall', hi: 'वर्षा', pa: 'ਮੀਂਹ', te: 'వర్షపాతం', ta: 'மழைப்பொழிவு', mr: 'पाऊस', gu: 'વરસાદ', kn: 'ಮಳೆ' },
};

const WEATHER_CONDITIONS = {
  clear: { en: 'Clear Sky', hi: 'साफ़ मौसम', pa: 'ਸਾਫ਼ ਅਸਮਾਨ', te: 'నిర్మల ఆకాశం', ta: 'தெளிவான வானம்', mr: 'स्वच्छ आकाश', gu: 'સ્વચ્છ આકાશ', kn: 'ಶುಭ್ರ ಆಕಾಶ' },
  clouds: { en: 'Cloudy', hi: 'बादल छाए हुए', pa: 'ਬੱਦਲਵਾਈ', te: 'మేఘావృతం', ta: 'மேகமூட்டம்', mr: 'ढगाळ हवामान', gu: 'વાદળછાયું', kn: 'ಮೋಡ ಕವಿದ ವಾತಾವರಣ' },
  rain: { en: 'Rain', hi: 'बारिश', pa: 'ਮੀਂਹ', te: 'వర్షం', ta: 'மழை', mr: 'पाऊस', gu: 'વરસાદ', kn: 'ಮಳೆ' },
  drizzle: { en: 'Light Drizzle', hi: 'हल्की बूंदाबांदी', pa: 'ਹਲਕੀ ਬੂੰਦਾ-ਬਾਂਦੀ', te: 'చిరుజల్లు', ta: 'சிறு தூறல்', mr: 'रिमझिम पाऊस', gu: 'ઝરમર વરસાદ', kn: 'ತುಂತುರು ಮಳೆ' },
  thunderstorm: { en: 'Thunderstorm', hi: 'आंधी-तूफ़ान', pa: 'ਤੂਫ਼ਾਨ', te: 'ఉరుముల వర్షం', ta: 'இடியுடன் மழை', mr: 'वादळी पाऊस', gu: 'વાવાઝોડું', kn: 'ಗುಡುಗು ಸಹಿತ ಮಳೆ' },
  mist: { en: 'Mist / Haze', hi: 'धुंध / कोहरा', pa: 'ਧੁੰਦ', te: 'పొగమంచు', ta: 'பனிமூட்டம்', mr: 'धुके', gu: 'ધુમ્મસ', kn: 'ಮಂಜು / ಧೂಳು' },
};

const SOIL_TYPE_LABELS = {
  'Alluvial Loam': { en: 'Alluvial Loam', hi: 'जलोढ़ दोमट मिट्टी', pa: 'ਜਲੋਢ ਦੋਮਟ ਮਿੱਟੀ', te: 'ఒండ్రు నేల', ta: 'வண்டல் மண்', mr: 'गाळाची दोमट माती', gu: 'કાંપની ગોરાડુ જમીન', kn: 'ಮೆಕ್ಕಲು ಮಣ್ಣು' },
  'Black Cotton Soil': { en: 'Black Cotton Soil', hi: 'काली कपास मिट्टी', pa: 'ਕਾਲੀ ਕਪਾਹ ਮਿੱਟੀ', te: 'నల్ల రేగడి నేల', ta: 'கரிசல் மண்', mr: 'काळी कापूस माती', gu: 'કાળી કપાસની જમીન', kn: 'ಕಪ್ಪು ಹತ್ತಿ ಮಣ್ಣು' },
  'Red Laterite Soil': { en: 'Red Laterite Soil', hi: 'लाल लैटेराइट मिट्टी', pa: 'ਲਾਲ ਮਿੱਟੀ', te: 'ఎర్ర నేల', ta: 'செம்மண்', mr: 'लाल तांबडी माती', gu: 'લાલ લેટેરાઇટ જમીન', kn: 'ಕೆಂಪು ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು' },
  'Sandy Arid Soil': { en: 'Sandy Arid Soil', hi: 'रेतीली शुष्क मिट्टी', pa: 'ਰੇਤਲੀ ਖੁਸ਼ਕ ਮਿੱਟੀ', te: 'ఇసుక నేల', ta: 'மணல் மண்', mr: 'वालुकामय कोरडी माती', gu: 'રેતાળ સૂકી જમીન', kn: 'ಮರಳು ಮಣ್ಣು' },
  'Clayey Loam': { en: 'Clayey Loam', hi: 'चिकनी दोमट मिट्टी', pa: 'ਚੀਕਣੀ ਦੋਮਟ ਮਿੱਟੀ', te: 'బంకమట్టి నేల', ta: 'களிமண்', mr: 'चिकण दोमट माती', gu: 'ચીકણી ગોરાડુ જમીન', kn: 'ಜೇಡಿಮಣ್ಣು' },
  'Silty Loam': { en: 'Silty Loam', hi: 'गाद दोमट मिट्टी', pa: 'ਗਾਰ ਦੋਮਟ ਮਿੱਟੀ', te: 'సిల్ట్ నేల', ta: 'வண்டல் களிமண்', mr: 'गाळयुक्त दोमट माती', gu: 'કાંપવાળી જમીન', kn: 'ಹೂಳು ಮಣ್ಣು' },
};

const IRRIGATION_LABELS = {
  drip: { en: 'Drip Irrigation', hi: 'ड्रिप (टपक) सिंचाई', pa: 'ਤੁਪਕਾ ਸਿੰਚਾਈ', te: 'బిందు సేద్యం (డ్రిప్)', ta: 'சொட்டு நீர்ப்பாசனம்', mr: 'ठिबक सिंचन', gu: 'ટપક સિંચાઈ', kn: 'ಹನಿ ನೀರಾವರಿ (ಡ್ರಿಪ್)' },
  sprinkler: { en: 'Sprinkler Irrigation', hi: 'फव्वारा सिंचाई', pa: 'ਫੁਹਾਰਾ ਸਿੰਚਾਈ', te: 'తుంపర సేద్యం', ta: 'தெளிப்பு நீர்ப்பாசனம்', mr: 'तुषार सिंचन', gu: 'ફુવારા સિંચાઈ', kn: 'ತುಂತುರು ನೀರಾವರಿ' },
  canal: { en: 'Canal / Furrow Irrigation', hi: 'नहर / मेड़ सिंचाई', pa: 'ਨਹਿਰੀ ਸਿੰਚਾਈ', te: 'కాలువ నీటిపారుదల', ta: 'கால்வாய் பாசனம்', mr: 'कालवा / सरी सिंचन', gu: 'નહેર / પાળ સિંચાઈ', kn: 'ಕಾಲುವೆ ನೀರಾವರಿ' },
  flood: { en: 'Flood Irrigation', hi: 'खुली सिंचाई', pa: 'ਖੁੱਲ੍ਹੀ ਸਿੰਚਾਈ', te: 'వరద నీటిపారుదల', ta: 'வெள்ளப் பாசனம்', mr: 'मोकळे पाणी सिंचन', gu: 'ઢાળિયા સિંચાઈ', kn: 'ಪ್ರವಾಹ ನೀರಾವರಿ' },
  rainfed: { en: 'Rainfed (No Supplemental Irrigation)', hi: 'वर्षा आधारित (सिंचाई रहित)', pa: 'ਬਰਸਾਤੀ (ਬਿਨਾਂ ਵਾਧੂ ਸਿੰਚਾਈ)', te: 'వర్షాధారం', ta: 'மானாவாரி (மழை சார்ந்தது)', mr: 'पावसावर आधारित', gu: 'વરસાદ આધારિત', kn: 'ಮಳೆಯಾಧಾರಿತ ಕೃಷಿ' },
};

const DISEASE_TRANSLATIONS = {
  'Tomato___Healthy': {
    name: {
      en: 'Healthy Tomato Leaf',
      hi: 'स्वस्थ टमाटर पत्ती (कोई रोग नहीं)',
      pa: 'ਸਿਹਤਮੰਦ ਟਮਾਟਰ ਪੱਤਾ',
      te: 'ఆరోగ్యకరమైన టమాటో ఆకు',
      ta: 'ஆரோக்கியமான தக்காளி இலை',
      mr: 'निरोगी टोमॅटो पान',
      gu: 'તંદુરસ્ત ટામેટાનું પાંદડું',
      kn: 'ಆರೋಗ್ಯಕರ ಟೊಮ್ಯಾಟೊ ಎಲೆ',
    },
    crop: { en: 'Tomato', hi: 'टमाटर', pa: 'ਟਮਾਟਰ', te: 'టమాటో', ta: 'தக்காளி', mr: 'टोमॅटो', gu: 'ટામેટા', kn: 'ಟೊಮ್ಯಾಟೊ' },
    pathogen: { en: 'None (Healthy)', hi: 'कोई नहीं (स्वस्थ)', pa: 'ਕੋਈ ਨਹੀਂ (ਸਿਹਤਮੰਦ)', te: 'ఏదీ లేదు (ఆరోగ్యకరం)', ta: 'இல்லை (ஆரோக்கியமானது)', mr: 'काहीही नाही (निरोगी)', gu: 'કોઈ નહીં (તંદુરસ્ત)', kn: 'ಯಾವುದೂ ಇಲ್ಲ (ಆರೋಗ್ಯಕರ)' },
    symptoms: {
      en: 'Uniform green chlorophyll pigmentation across the leaflet without necrotic spots, yellow halos, or water-soaked lesions.',
      hi: 'बिना किसी धब्बे, पीले घेरे या जल-सिंचित घावों के एक समान हरा रंग।',
      pa: 'ਬਿਨਾਂ ਕਿਸੇ ਧੱਬੇ ਜਾਂ ਪੀਲੇ ਘੇਰੇ ਦੇ ਇਕਸਾਰ ਹਰਾ ਰੰਗ।',
      te: 'మచ్చలు లేదా పసుపు వలయాలు లేకుండా సమానమైన ఆకుపచ్చ రంగు.',
      ta: 'புள்ளிகள் அல்லது மஞ்சள் வளையம் இல்லாமல் சீரான பச்சை நிறம்.',
      mr: 'कोणत्याही डागांशिवाय किंवा पिवळ्या कडांशिवाय एकसमान हिरवा रंग.',
      gu: 'કોઈ પણ ડાઘ કે પીળાશ વગર એકસમાન લીલો રંગ.',
      kn: 'ಯಾವುದೇ ಕಲೆಗಳು ಅಥವಾ ಹಳದಿ ವಲಯಗಳಿಲ್ಲದೆ ಏಕರೂಪದ ಹಸಿರು ಬಣ್ಣ.',
    },
    guidance: {
      en: 'No disease treatment required. Continue routine scouting, balanced NPK nutrition, and avoid evening overhead irrigation.',
      hi: 'किसी उपचार की आवश्यकता नहीं। नियमित खेत निरीक्षण, संतुलित पोषण और सुबह के समय सिंचाई जारी रखें।',
      pa: 'ਕਿਸੇ ਇਲਾਜ ਦੀ ਲੋੜ ਨਹੀਂ। ਨਿਯਮਤ ਨਿਰੀਖਣ ਅਤੇ ਸੰਤੁਲਿਤ ਖਾਦ ਜਾਰੀ ਰੱਖੋ।',
      te: 'ఎటువంటి చికిత్స అవసరం లేదు. సాధారణ పంట పరిశీలన మరియు సమతుల్య పోషణ కొనసాగించండి.',
      ta: 'சிகிச்சை தேவையில்லை. வழக்கமான கண்காணிப்பு மற்றும் சமச்சீர் ஊட்டச்சத்தைத் தொடரவும்.',
      mr: 'कोणत्याही उपचाराची गरज नाही. नियमित पाहणी व संतुलित पोषण सुरू ठेवा.',
      gu: 'કોઈ ઉપચારની જરૂર નથી. નિયમિત નિરીક્ષણ અને સંતુલિત પોષણ ચાલુ રાખો.',
      kn: 'ಯಾವುದೇ ರೋಗ ಚಿಕಿತ್ಸೆ ಅಗತ್ಯವಿಲ್ಲ. ನಿಯಮಿತ ಪರಿಶೀಲನೆ ಮತ್ತು ಸಮತೋಲಿತ ಪೋಷಣೆಯನ್ನು ಮುಂದುವರಿಸಿ.',
    },
  },
  'Tomato___Early_blight': {
    name: { en: 'Tomato Early Blight (Alternaria solani)', hi: 'टमाटर अगेती झुलसा (Alternaria solani)', pa: 'ਟਮਾਟਰ ਅਗੇਤਾ ਝੁਲਸ ਰੋਗ', te: 'టమాటో ముందస్తు ఎండు తెగులు', ta: 'தக்காளி முன்கூட்டிய கருகல் நோய்', mr: 'टोमॅटो लवकर करपा रोग', gu: 'ટામેટા અગેતરો સુકારો', kn: 'ಟೊಮ್ಯಾಟೊ ಆರಂಭಿಕ ಅಂಗಮಾರಿ ರೋಗ' },
    crop: { en: 'Tomato', hi: 'टमाटर', pa: 'ਟਮਾਟਰ', te: 'టమాటో', ta: 'தக்காளி', mr: 'टोमॅटो', gu: 'ટામેટા', kn: 'ಟೊಮ್ಯಾಟೊ' },
    pathogen: { en: 'Fungal', hi: 'फफूंद (कवक)', pa: 'ਉੱਲੀ (ਫੰਗਲ)', te: 'శిలీంధ్రం', ta: 'பூஞ்சை', mr: 'बुरशीजन्य', gu: 'ફૂગ', kn: 'ಶಿಲೀಂಧ್ರ (ಫಂಗಲ್)' },
    symptoms: {
      en: 'Dark brown concentric target-spot rings with yellow halos on older lower leaves.',
      hi: 'पुरानी निचली पत्तियों पर पीले घेरे के साथ गहरे भूरे रंग के गोल चकत्ते।',
      pa: 'ਪੁਰਾਣੇ ਹੇਠਲੇ ਪੱਤਿਆਂ ਉੱਤੇ ਪੀਲੇ ਘੇਰੇ ਵਾਲੇ ਗੂੜ੍ਹੇ ਭੂਰੇ ਗੋਲ ਧੱਬੇ।',
      te: 'కింది పాత ఆకులపై పసుపు వలయంతో ముదురు గోధుమ రంగు వలయాకార మచ్చలు.',
      ta: 'கீழ் இலைகளில் மஞ்சள் வளையத்துடன் கூடிய அடர் பழுப்பு வட்டப் புள்ளிகள்.',
      mr: 'खालच्या जुन्या पानांवर पिवळ्या कडेसह गडद तपकिरी गोल ठिपके.',
      gu: 'જૂના નીચેના પાંદડા પર પીળી કિનારી સાથે ઘેરા બદામી ગોળ ડાઘ.',
      kn: 'ಕೆಳಗಿನ ಹಳೆಯ ಎಲೆಗಳ ಮೇಲೆ ಹಳದಿ ವಲಯದೊಂದಿಗೆ ಗಾಢ ಕಂದು ಬಣ್ಣದ ವೃತ್ತಾಕಾರದ ಚುಕ್ಕೆಗಳು.',
    },
    guidance: {
      en: 'Remove lower infected leaves, avoid overhead watering, practice 3-year crop rotation, and consult local KVK for approved protective fungicides.',
      hi: 'संक्रमित निचली पत्तियां हटाएं, ऊपर से सिंचाई न करें, 3-वर्षीय फसल चक्र अपनाएं और नजदीकी कृषि विज्ञान केंद्र से अनुमोदित फफूंदनाशी की सलाह लें।',
      pa: 'ਪ੍ਰਭਾਵਿਤ ਹੇਠਲੇ ਪੱਤੇ ਹਟਾਓ, ਉੱਪਰੋਂ ਪਾਣੀ ਦੇਣ ਤੋਂ ਬਚੋ, 3 ਸਾਲਾ ਫ਼ਸਲੀ ਚੱਕਰ ਅਪਣਾਓ ਅਤੇ KVK ਤੋਂ ਮਨਜ਼ੂਰ ਉੱਲੀਨਾਸ਼ਕ ਦੀ ਸਲਾਹ ਲਓ।',
      te: 'వ్యాధి సోకిన కింది ఆకులను తొలగించి, పైనుండి నీరు పోయడం ఆపండి మరియు KVK సలహాతో తగిన శిలీంధ్ర నాశిని వాడండి.',
      ta: 'பாதிக்கப்பட்ட கீழ் இலைகளை அகற்றி, மேல்வழி நீர்ப்பாசனத்தை தவிர்த்து, KVK ஆலோசனைப்படி பூஞ்சாணக் கொல்லி பயன்படுத்தவும்.',
      mr: 'संसर्गित खालची पाने काढून टाका, वरून पाणी देणे टाळा आणि KVK सल्ल्याने बुरशीनाशक वापरा.',
      gu: 'રોગિષ્ઠ નીચેના પાંદડા દૂર કરો, ઉપરથી પાણી છાંટવાનું ટાળો અને KVK ની સલાહ મુજબ ફૂગનાશક વાપરો.',
      kn: 'ಸೋಂಕಿತ ಕೆಳಗಿನ ಎಲೆಗಳನ್ನು ತೆಗೆದುಹಾಕಿ, ಮೇಲಿನಿಂದ ನೀರು ಹಾಯಿಸುವುದನ್ನು ತಪ್ಪಿಸಿ ಮತ್ತು KVK ಸಲಹೆಯಂತೆ ಶಿಲೀಂಧ್ರನಾಶಕ ಬಳಸಿ.',
    },
  },
  'Tomato___Late_blight': {
    name: { en: 'Tomato Late Blight (Phytophthora infestans)', hi: 'टमाटर पछेती झुलसा (Phytophthora infestans)', pa: 'ਟਮਾਟਰ ਪਛੇਤਾ ਝੁਲਸ ਰੋਗ', te: 'టమాటో ఆలస్యపు ఎండు తెగులు', ta: 'தக்காளி தாமதக் கருகல் நோய்', mr: 'टोमॅटो उशिरा येणारा करपा', gu: 'ટામેટા પછેતરો સુકારો', kn: 'ಟೊಮ್ಯಾಟೊ ತಡವಾದ ಅಂಗಮಾರಿ ರೋಗ' },
    crop: { en: 'Tomato', hi: 'टमाटर', pa: 'ਟਮਾਟਰ', te: 'టమాటో', ta: 'தக்காளி', mr: 'टोमॅटो', gu: 'ટામેટા', kn: 'ಟೊಮ್ಯಾಟೊ' },
    pathogen: { en: 'Oomycete', hi: 'जल कवक (Oomycete)', pa: 'ਪਾਣੀ ਉੱਲੀ (Oomycete)', te: 'ఓమైసీట్', ta: 'ஊமைசீட் பூஞ்சை', mr: 'जल-बुरशी (Oomycete)', gu: 'ઓમાયસીટ ફૂગ', kn: 'ಓಮೈಸೀಟ್ ಶಿಲೀಂಧ್ರ' },
    symptoms: {
      en: 'Water-soaked dark green to brown leaf lesions with pale whitish growth on undersides in humid weather.',
      hi: 'नमी वाले मौसम में पत्तियों पर पानी जैसे गहरे भूरे धब्बे और निचली सतह पर हल्की सफेद परत।',
      pa: 'ਨਮੀ ਵਾਲੇ ਮੌਸਮ ਵਿੱਚ ਪੱਤਿਆਂ ਤੇ ਪਾਣੀ ਵਰਗੇ ਭੂਰੇ ਧੱਬੇ ਅਤੇ ਹੇਠਾਂ ਚਿੱਟੀ ਪਰਤ।',
      te: 'తేమ వాతావరణంలో ఆకులపై నీరు నానిన గోధుమ మచ్చలు మరియు కింద తెల్లటి పొర.',
      ta: 'ஈரப்பதத்தில் இலைகளில் நீர் நனைந்த பழுப்பு புள்ளிகள் மற்றும் அடிப்பகுதியில் வெள்ளை வளர்ச்சி.',
      mr: 'दमट हवामानात पानांवर पाणथळ तपकिरी डाग आणि खाली पांढरट बुरशी.',
      gu: 'ભેજવાળા હવામાનમાં પાંદડા પર પાણી ભરેલા બદામી ડાઘ અને નીચે સફેદ છારી.',
      kn: 'ತೇವಾಂಶವುಳ್ಳ ಹವಾಮಾನದಲ್ಲಿ ಎಲೆಗಳ ಮೇಲೆ ನೀರು ತುಂಬಿದ ಕಂದು ಕಲೆಗಳು ಮತ್ತು ಕೆಳಭಾಗದಲ್ಲಿ ಬಿಳಿ ಬೆಳವಣಿಗೆ.',
    },
    guidance: {
      en: 'Destroy heavily infected foliage promptly, improve air circulation, avoid evening sprinkler irrigation, and seek rapid agronomy advice.',
      hi: 'अत्यधिक संक्रमित पत्तियों को तुरंत नष्ट करें, हवादार दूरी रखें, शाम को स्प्रिंकलर न चलाएं और कृषि विशेषज्ञ से तुरंत सलाह लें।',
      pa: 'ਜ਼ਿਆਦਾ ਖਰਾਬ ਪੱਤੇ ਤੁਰੰਤ ਨਸ਼ਟ ਕਰੋ, ਹਵਾ ਦੀ ਆਵਾਜਾਈ ਵਧਾਓ ਅਤੇ ਸ਼ਾਮ ਨੂੰ ਫੁਹਾਰਾ ਸਿੰਚਾਈ ਨਾ ਕਰੋ।',
      te: 'తీవ్రంగా సోకిన ఆకులను వెంటనే నాశనం చేయండి, గాలి ప్రసరణ పెంచండి మరియు వ్యవసాయ సలహా తీసుకోండి.',
      ta: 'கடுமையாக பாதிக்கப்பட்ட இலைகளை உடனடியாக அழித்து, காற்றோட்டத்தை மேம்படுத்தவும்.',
      mr: 'जास्त बाधित पाने त्वरित नष्ट करा, हवा खेळती ठेवा आणि संध्याकाळी तुषार सिंचन टाळा.',
      gu: 'વધુ અસરગ્રસ્ત પાંદડા તરત દૂર કરો, હવાની અવરજવર વધારો અને સાંજે ફુવારા સિંચાઈ ટાળો.',
      kn: 'ತೀವ್ರವಾಗಿ ಸೋಂಕಿತ ಎಲೆಗಳನ್ನು ತಕ್ಷಣ ನಾಶಪಡಿಸಿ, ಗಾಳಿಯ ಹರಿವನ್ನು ಹೆಚ್ಚಿಸಿ ಮತ್ತು ಕೃಷಿ ತಜ್ಞರ ಸಲಹೆ ಪಡೆಯಿರಿ.',
    },
  },
  'Rice___Healthy': {
    name: {
      en: 'Healthy Rice Leaf',
      hi: 'स्वस्थ धान पत्ती (कोई रोग नहीं)',
      pa: 'ਸਿਹਤਮੰਦ ਝੋਨੇ ਦਾ ਪੱਤਾ',
      te: 'ఆరోగ్యకరమైన వరి ఆకు',
      ta: 'ஆரோக்கியமான நெல் இலை',
      mr: 'निरोगी भात पान',
      gu: 'તંદુરસ્ત ડાંગરનું પાંદડું',
      kn: 'ಆರೋಗ್ಯಕರ ಭತ್ತದ ಎಲೆ',
    },
    crop: { en: 'Rice', hi: 'धान', pa: 'ਝੋਨਾ', te: 'వరి', ta: 'நெல்', mr: 'भात', gu: 'ડાંગર', kn: 'ಭತ್ತ' },
    pathogen: { en: 'None (Healthy)', hi: 'कोई नहीं (स्वस्थ)', pa: 'ਕੋਈ ਨਹੀਂ (ਸਿਹਤਮੰਦ)', te: 'ఏదీ లేదు (ఆరోగ్యకరం)', ta: 'இல்லை (ஆரோக்கியமானது)', mr: 'काहीही नाही (निरोगी)', gu: 'કોઈ નહીં (તંદુરસ્ત)', kn: 'ಯಾವುದೂ ಇಲ್ಲ (ಆರೋಗ್ಯಕರ)' },
    symptoms: {
      en: 'Uniform green leaf blade with intact parallel venation and no spindle lesions or brown spots.',
      hi: 'समान हरी पत्ती, स्पष्ट समानांतर नसें तथा किसी ब्लास्ट या भूरे धब्बे के लक्षण नहीं।',
      pa: 'ਬਿਨਾਂ ਕਿਸੇ ਬਲਾਸਟ ਜਾਂ ਭੂਰੇ ਧੱਬੇ ਦੇ ਇਕਸਾਰ ਹਰੀ ਪੱਤੀ।',
      te: 'మచ్చలు లేకుండా సమానమైన ఆకుపచ్చ వరి ఆకు.',
      ta: 'புள்ளிகள் இல்லாத சீரான பச்சை நிற நெல் இலை.',
      mr: 'कोणत्याही करपा किंवा तपकिरी ठिपक्यांशिवाय एकसमान हिरवे पान.',
      gu: 'કોઈ પણ ડાઘ વગર એકસમાન લીલું ડાંગરનું પાંદડું.',
      kn: 'ಯಾವುದೇ ಕಲೆಗಳಿಲ್ಲದ ಏಕರೂಪದ ಹಸಿರು ಭತ್ತದ ಎಲೆ.',
    },
    guidance: {
      en: 'No disease intervention needed. Maintain recommended field water depth, split nitrogen timing, and periodic scouting.',
      hi: 'किसी उपचार की आवश्यकता नहीं। खेत में अनुशंसित जल स्तर और संतुलित विभाजित नाइट्रोजन बनाए रखें।',
      pa: 'ਕਿਸੇ ਦਵਾਈ ਦੀ ਲੋੜ ਨਹੀਂ। ਖੇਤ ਵਿੱਚ ਸਹੀ ਪਾਣੀ ਪੱਧਰ ਅਤੇ ਸੰਤੁਲਿਤ ਖਾਦ ਬਣਾਈ ਰੱਖੋ।',
      te: 'చికిత్స అవసరం లేదు. పొలంలో తగిన నీటి మట్టం మరియు సమతుల్య ఎరువులు కొనసాగించండి.',
      ta: 'சிகிச்சை தேவையில்லை. வயலில் சீரான நீர் மட்டம் மற்றும் உர மேலாண்மையை தொடரவும்.',
      mr: 'उपचारांची गरज नाही. शेतात योग्य पाणी पातळी आणि संतुलित खत व्यवस्थापन ठेवा.',
      gu: 'કોઈ ઉપચાર જરૂરી નથી. ખેતરમાં યોગ્ય પાણી અને ખાતરનું સંતુલન જાળવો.',
      kn: 'ಚಿಕಿತ್ಸೆ ಅಗತ್ಯವಿಲ್ಲ. ಗದ್ದೆಯಲ್ಲಿ ಶಿಫಾರಸು ಮಾಡಿದ ನೀರಿನ ಮಟ್ಟ ಮತ್ತು ಸಮತೋಲಿತ ಪೋಷಣೆಯನ್ನು ಮುಂದುವರಿಸಿ.',
    },
  },
  'Rice___Leaf_blast': {
    name: { en: 'Rice Leaf Blast (Magnaporthe oryzae)', hi: 'धान पत्ती झोंका / ब्लास्ट रोग', pa: 'ਝੋਨੇ ਦਾ ਭੁਰੜ / ਬਲਾਸਟ ਰੋਗ', te: 'వరి ఆకు బ్లాస్ట్ (అగ్గి తెగులు)', ta: 'நெல் இலைக் குலை நோய்', mr: 'भात करपा (ब्लास्ट) रोग', gu: 'ડાંગરનો પાન બ્લાસ્ટ રોગ', kn: 'ಭತ್ತದ ಎಲೆ ಬೆಂಕಿ ರೋಗ (ಬ್ಲಾಸ್ಟ್)' },
    crop: { en: 'Rice', hi: 'धान', pa: 'ਝੋਨਾ', te: 'వరి', ta: 'நெல்', mr: 'भात', gu: 'ડાંગર', kn: 'ಭತ್ತ' },
    pathogen: { en: 'Fungal', hi: 'फफूंद (कवक)', pa: 'ਉੱਲੀ (ਫੰਗਲ)', te: 'శిలీంధ్రం', ta: 'பூஞ்சை', mr: 'बुरशीजन्य', gu: 'ફૂગ', kn: 'ಶಿಲೀಂಧ್ರ (ಫಂಗಲ್)' },
    symptoms: {
      en: 'Spindle- or diamond-shaped lesions with grayish-white centers and reddish-brown margins.',
      hi: 'भूरे-लाल किनारों और सफेदी-सलेटी केंद्र वाले तकुए या हीरे के आकार के धब्बे।',
      pa: 'ਸਲੇਟੀ-ਚਿੱਟੇ ਕੇਂਦਰ ਅਤੇ ਭੂਰੇ-ਲਾਲ ਕਿਨਾਰਿਆਂ ਵਾਲੇ ਹੀਰੇ ਵਰਗੇ ਧੱਬੇ।',
      te: 'బూడిద-తెలుపు మధ్యభాగం మరియు ఎరుపు-గోధుమ అంచులతో డైమండ్ ఆకారపు మచ్చలు.',
      ta: 'சாம்பல்-வெள்ளை மையம் மற்றும் பழுப்பு ஓரங்களுடன் கூடிய வைர வடிவப் புள்ளிகள்.',
      mr: 'करड्या-पांढऱ्या मध्यासह व लालसर-तपकिरी कडेचे हिऱ्यासारखे ठिपके.',
      gu: 'રાખોડી-સફેદ મધ્ય અને લાલ-બદામી કિનારીવાળા હીરા આકારના ડાઘ.',
      kn: 'ಬೂದು-ಬಿಳಿ ಮಧ್ಯಭಾಗ ಮತ್ತು ಕೆಂಪು-ಕಂದು ಅಂಚುಗಳಿರುವ ವಜ್ರಾಕಾರದ ಕಲೆಗಳು.',
    },
    guidance: {
      en: 'Avoid excess split urea application, maintain steady field water depth, and consult local KVK for blast-specific management.',
      hi: 'अधिक यूरिया डालने से बचें, खेत में स्थिर जल स्तर रखें और ब्लास्ट प्रबंधन हेतु KVK से संपर्क करें।',
      pa: 'ਵਾਧੂ ਯੂਰੀਆ ਤੋਂ ਬਚੋ, ਖੇਤ ਵਿੱਚ ਪਾਣੀ ਦਾ ਪੱਧਰ ਸਥਿਰ ਰੱਖੋ ਅਤੇ KVK ਨਾਲ ਸੰਪਰਕ ਕਰੋ।',
      te: 'అధిక యూరియా వాడకాన్ని తగ్గించి, పొలంలో స్థిరమైన నీటి మట్టాన్ని ఉంచండి.',
      ta: 'அதிக யூரியா இடுவதைத் தவிர்த்து வயலில் சீரான நீர் மட்டத்தைப் பராமரிக்கவும்.',
      mr: 'जास्त युरिया वापरणे टाळा, शेतात योग्य पाणी पातळी राखा आणि KVK चा सल्ला घ्या.',
      gu: 'વધુ પડતું યુરિયા ટાળો, ખેતરમાં યોગ્ય પાણીનું સ્તર જાળવો અને KVK નો સંપર્ક કરો.',
      kn: 'ಹೆಚ್ಚುವರಿ ಯೂರಿಯಾ ಬಳಕೆಯನ್ನು ತಪ್ಪಿಸಿ, ಗದ್ದೆಯಲ್ಲಿ ಸ್ಥಿರ ನೀರಿನ ಮಟ್ಟ ಕಾಪಾಡಿ ಮತ್ತು KVK ಸಲಹೆ ಪಡೆಯಿರಿ.',
    },
  },
  'Rice___Brown_spot': {
    name: {
      en: 'Rice Brown Spot (Bipolaris oryzae)',
      hi: 'धान भूरा धब्बा रोग (Brown Spot)',
      pa: 'ਝੋਨੇ ਦਾ ਭੂਰੇ ਧੱਬੇ ਦਾ ਰੋਗ',
      te: 'వరి గోధుమ మచ్చ తెగులు',
      ta: 'நெல் பழுப்புப் புள்ளி நோய்',
      mr: 'भात तपकिरी ठिपके रोग',
      gu: 'ડાંગરનો બદામી ડાઘ રોગ',
      kn: 'ಭತ್ತದ ಕಂದು ಚುಕ್ಕೆ ರೋಗ',
    },
    crop: { en: 'Rice', hi: 'धान', pa: 'ਝੋਨਾ', te: 'వరి', ta: 'நெல்', mr: 'भात', gu: 'ડાંગર', kn: 'ಭತ್ತ' },
    pathogen: { en: 'Fungal', hi: 'फफूंद (कवक)', pa: 'ਉੱਲੀ (ਫੰਗਲ)', te: 'శిలీంధ్రం', ta: 'பூஞ்சை', mr: 'बुरशीजन्य', gu: 'ફૂગ', kn: 'ಶಿಲೀಂಧ್ರ (ಫಂಗಲ್)' },
    symptoms: {
      en: 'Circular to oval dark-brown lesions scattered across the leaf blade, often with a faint yellow halo.',
      hi: 'पत्ती पर बिखरे हुए गोल या अंडाकार गहरे भूरे धब्बे, जिनके चारों ओर हल्का पीला घेरा होता है।',
      pa: 'ਪੱਤਿਆਂ ਉੱਤੇ ਖਿੱਲਰੇ ਗੋਲ ਜਾਂ ਅੰਡਾਕਾਰ ਗੂੜ੍ਹੇ ਭੂਰੇ ਧੱਬੇ।',
      te: 'ఆకుపై చెల్లాచెదురుగా ఉన్న గుండ్రని ముదురు గోధుమ మచ్చలు.',
      ta: 'இலையில் பரவலாகக் காணப்படும் வட்ட அல்லது நீள்வட்ட அடர் பழுப்புப் புள்ளிகள்.',
      mr: 'पानावर विखुरलेले गोलसर किंवा अंडाकृती गडद तपकिरी ठिपके.',
      gu: 'પાંદડા પર ફેલાયેલા ગોળ કે અંડાકાર ઘેરા બદામી ડાઘ.',
      kn: 'ಎಲೆಯ ಮೇಲೆ ಹರಡಿರುವ ದುಂಡಗಿನ ಅಥವಾ ಅಂಡಾಕಾರದ ಗಾಢ ಕಂದು ಬಣ್ಣದ ಕಲೆಗಳು.',
    },
    guidance: {
      en: 'Check soil potassium and nitrogen balance, avoid prolonged moisture stress, and verify management options with local KVK.',
      hi: 'मिट्टी में पोटाश व नाइट्रोजन का संतुलन जांचें, नमी की कमी से बचाएं और KVK से सलाह लें।',
      pa: 'ਮਿੱਟੀ ਵਿੱਚ ਪੋਟਾਸ਼ ਤੇ ਨਾਈਟ੍ਰੋਜਨ ਦਾ ਸੰਤੁਲਨ ਜਾਂਚੋ ਅਤੇ KVK ਤੋਂ ਸਲਾਹ ਲਓ।',
      te: 'నేలలో పొటాషియం, నైట్రోజన్ సమతుల్యతను సరిచూసి KVK సలహా తీసుకోండి.',
      ta: 'மண்ணில் பொட்டாசியம் மற்றும் நைட்ரஜன் சமநிலையைச் சரிபார்த்து KVK ஆலோசனை பெறவும்.',
      mr: 'मातीतील पोटॅश व नायट्रोजनचे प्रमाण तपासा आणि KVK सल्ला घ्या.',
      gu: 'જમીનમાં પોટાશ અને નાઇટ્રોજનનું સંતુલન ચકાસો અને KVK ની સલાહ લો.',
      kn: 'ಮಣ್ಣಿನಲ್ಲಿ ಪೊಟ್ಯಾಸಿಯಮ್ ಮತ್ತು ಸಾರಜನಕ ಸಮತೋಲನವನ್ನು ಪರಿಶೀಲಿಸಿ ಹಾಗೂ KVK ಸಲಹೆ ಪಡೆಯಿರಿ.',
    },
  },
};

export function translateCropName(lang, cropKey) {
  const key = (cropKey || '').toLowerCase();
  return CROP_NAMES[key]?.[lang] || CROP_NAMES[key]?.en || cropKey;
}

export function translateFeatureName(lang, featKey) {
  return FEATURE_LABELS[featKey]?.[lang] || FEATURE_LABELS[featKey]?.en || featKey;
}

export function translateWeatherCondition(lang, conditionKey, rawCondition) {
  const k = (conditionKey || '').toLowerCase();
  if (WEATHER_CONDITIONS[k]?.[lang]) return WEATHER_CONDITIONS[k][lang];
  const raw = (rawCondition || '').toLowerCase();
  if (raw.includes('clear') || raw.includes('sunny')) return WEATHER_CONDITIONS.clear[lang] || rawCondition;
  if (raw.includes('cloud')) return WEATHER_CONDITIONS.clouds[lang] || rawCondition;
  if (raw.includes('thunder')) return WEATHER_CONDITIONS.thunderstorm[lang] || rawCondition;
  if (raw.includes('drizzle')) return WEATHER_CONDITIONS.drizzle[lang] || rawCondition;
  if (raw.includes('rain')) return WEATHER_CONDITIONS.rain[lang] || rawCondition;
  if (raw.includes('mist') || raw.includes('fog') || raw.includes('haze')) return WEATHER_CONDITIONS.mist[lang] || rawCondition;
  return rawCondition || '';
}

export function translateSoilType(lang, val) {
  return SOIL_TYPE_LABELS[val]?.[lang] || SOIL_TYPE_LABELS[val]?.en || val;
}

export function translateIrrigation(lang, val) {
  const k = (val || '').toLowerCase();
  return IRRIGATION_LABELS[k]?.[lang] || IRRIGATION_LABELS[k]?.en || val;
}

export function translateDiseaseInfo(lang, classId, fallbackObj = {}) {
  const entry = DISEASE_TRANSLATIONS[classId];
  if (!entry) {
    return {
      name: fallbackObj.condition_name || classId,
      crop: fallbackObj.crop || '',
      pathogen: fallbackObj.pathogen_type || '',
      symptoms: fallbackObj.symptoms || '',
      guidance: fallbackObj.management_guidance || '',
    };
  }
  return {
    name: entry.name[lang] || entry.name.en,
    crop: entry.crop[lang] || entry.crop.en,
    pathogen: entry.pathogen[lang] || entry.pathogen.en,
    symptoms: entry.symptoms[lang] || entry.symptoms.en,
    guidance: entry.guidance[lang] || entry.guidance.en,
  };
}

const INCONCLUSIVE_NEXT_STEPS_I18N = {
  en: [
    'Do NOT apply fungicides or chemical sprays based on an unconfirmed scan.',
    'Retake a sharp, close-up photo of a single Tomato or Rice leaf in natural daylight against a plain background.',
    'Inspect both upper and lower leaf surfaces visually for clear spots, rings, or mold.',
    'Consult a local Krishi Vigyan Kendra (KVK) or agronomist for confirmation.',
  ],
  hi: [
    'अनिश्चित परिणाम के आधार पर कोई फफूंदनाशी या रासायनिक छिड़काव न करें।',
    'दिन की रोशनी में सादी पृष्ठभूमि पर एक टमाटर या धान की पत्ती की स्पष्ट, पास की फोटो दोबारा लें।',
    'धब्बों या फफूंद के लिए पत्ती की ऊपरी व निचली दोनों सतहों को ध्यान से देखें।',
    'पुष्टि के लिए नजदीकी कृषि विज्ञान केंद्र (KVK) या कृषि विशेषज्ञ से संपर्क करें।',
  ],
  pa: [
    'ਅਨਿਸ਼ਚਿਤ ਨਤੀਜੇ ਦੇ ਆਧਾਰ ਤੇ ਕੋਈ ਰਸਾਇਣਕ ਛਿੜਕਾਅ ਨਾ ਕਰੋ।',
    'ਦਿਨ ਦੀ ਰੌਸ਼ਨੀ ਵਿੱਚ ਸਾਫ਼ ਪਿਛੋਕੜ ਉੱਤੇ ਟਮਾਟਰ ਜਾਂ ਝੋਨੇ ਦੇ ਪੱਤੇ ਦੀ ਸਾਫ਼ ਫੋਟੋ ਦੁਬਾਰਾ ਲਓ।',
    'ਪੱਤੇ ਦੇ ਉੱਪਰਲੇ ਅਤੇ ਹੇਠਲੇ ਦੋਵੇਂ ਪਾਸੇ ਧਿਆਨ ਨਾਲ ਦੇਖੋ।',
    'ਪੁਸ਼ਟੀ ਲਈ KVK ਜਾਂ ਖੇਤੀਬਾੜੀ ਮਾਹਿਰ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।',
  ],
  te: [
    'ధృవీకరించని ఫలితం ఆధారంగా రసాయన మందులు వాడవద్దు.',
    'పగటి వెలుతురులో సాధారణ నేపథ్యంలో టమాటో లేదా వరి ఆకు యొక్క స్పష్టమైన ఫోటోను మళ్ళీ తీయండి.',
    'ఆకు పైభాగం మరియు కింది భాగాన్ని మచ్చల కోసం పరిశీలించండి.',
    'నిర్ధారణ కోసం స్థానిక KVK లేదా వ్యవసాయ నిపుణుడిని సంప్రదించండి.',
  ],
  ta: [
    'உறுதிப்படுத்தப்படாத முடிவின் அடிப்படையில் பூஞ்சாணக் கொல்லி அல்லது ரசாயனங்களைத் தெளிக்க வேண்டாம்.',
    'பகல் வெளிச்சத்தில் சாதாரண பின்னணியில் தக்காளி அல்லது நெல் இலையின் தெளிவான படத்தை மீண்டும் எடுக்கவும்.',
    'இலையின் மேல் மற்றும் கீழ் பகுதிகளைப் புள்ளிகளுக்காக நேரில் சரிபார்க்கவும்.',
    'உறுதிப்படுத்த அருகிலுள்ள KVK அல்லது வேளாண் அதிகாரியை அணுகவும்.',
  ],
  mr: [
    'अनिश्चित निकालावर आधारित कोणतीही बुरशीनाशक किंवा रासायनिक फवारणी करू नका.',
    'सूर्यप्रकाशात साध्या पार्श्वभूमीवर टोमॅटो किंवा भाताच्या पानाचा स्पष्ट जवळचा फोटो पुन्हा घ्या.',
    'पानाची वरची व खालची बाजू ठिपक्यांसाठी प्रत्यक्ष तपासा.',
    'खात्रीसाठी जवळच्या KVK किंवा कृषी तज्ञांचा सल्ला घ्या.',
  ],
  gu: [
    'અનિશ્ચિત પરિણામ પર આધાર રાખીને કોઈ ફૂગનાશક કે રસાયણ છાંટશો નહીં.',
    'દિવસના પ્રકાશમાં સાદા બેકગ્રાઉન્ડ પર ટામેટા કે ડાંગરના પાંદડાનો સ્પષ્ટ ફોટો ફરી લો.',
    'પાંદડાની ઉપર અને નીચેની સપાટી જાતે તપાસો.',
    'ખાતરી માટે નજીકના KVK અથવા કૃષિ નિષ્ણાતની સલાહ લો.',
  ],
  kn: [
    'ದೃಢೀಕರಿಸದ ಸ್ಕ್ಯಾನ್ ಆಧಾರದ ಮೇಲೆ ಯಾವುದೇ ಶಿಲೀಂಧ್ರನಾಶಕ ಅಥವಾ ರಾಸಾಯನಿಕಗಳನ್ನು ಸಿಂಪಡಿಸಬೇಡಿ.',
    'ಬೆಳಕಿನಲ್ಲಿ ಸರಳ ಹಿನ್ನೆಲೆಯಲ್ಲಿ ಟೊಮ್ಯಾಟೊ ಅಥವಾ ಭತ್ತದ ಎಲೆಯ ಸ್ಪಷ್ಟ, ಹತ್ತಿರದ ಫೋಟೋವನ್ನು ಮತ್ತೆ ತೆಗೆದುಕೊಳ್ಳಿ.',
    'ಕಲೆಗಳು ಅಥವಾ ಶಿಲೀಂಧ್ರಕ್ಕಾಗಿ ಎಲೆಯ ಮೇಲ್ಭಾಗ ಮತ್ತು ಕೆಳಭಾಗವನ್ನು ನೇರವಾಗಿ ಪರಿಶೀಲಿಸಿ.',
    'ದೃಢೀಕರಣಕ್ಕಾಗಿ ಸ್ಥಳೀಯ KVK ಅಥವಾ ಕೃಷಿ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
  ],
};

export function translateDiseaseExplanation(lang, scanResult) {
  if (!scanResult) return '';
  if (lang === 'en') {
    return scanResult.simple_explanation || '';
  }
  const loc = translateDiseaseInfo(lang, scanResult.predicted_class, scanResult);
  const conf = scanResult.confidence_percent ?? 0;
  if (scanResult.status === 'inconclusive') {
    const templates = {
      hi: `मॉडल का उच्चतम मिलान ${loc.name} (${conf}%) रहा, जो पक्की पुष्टि के लिए आवश्यक 60% सीमा से कम है।`,
      pa: `ਮਾਡਲ ਦਾ ਸਭ ਤੋਂ ਨੇੜਲਾ ਨਤੀਜਾ ${loc.name} (${conf}%) ਰਿਹਾ, ਜੋ ਪੱਕੀ ਪੁਸ਼ਟੀ ਲਈ 60% ਤੋਂ ਘੱਟ ਹੈ।`,
      te: `మోడల్ యొక్క అత్యధిక సరిపోలిక ${loc.name} (${conf}%) మాత్రమే, ఇది నిర్ధారణకు అవసరమైన 60% కంటే తక్కువ.`,
      ta: `மாதிரியின் அதிகபட்ச பொருத்தம் ${loc.name} (${conf}%), இது உறுதிப்படுத்த தேவையான 60% வரம்பை விட குறைவு.`,
      mr: `मॉडेलचा सर्वाधिक अंदाज ${loc.name} (${conf}%) आहे, जो खात्रीशीर निदानासाठी आवश्यक 60% पेक्षा कमी आहे.`,
      gu: `મોડેલનો સૌથી વધુ મેળ ${loc.name} (${conf}%) છે, જે પાકી ખાતરી માટે જરૂરી 60% કરતાં ઓછો છે.`,
      kn: `ಮಾದರಿಯ ಗರಿಷ್ಠ ಹೊಂದಾಣಿಕೆ ${loc.name} (${conf}%) ಆಗಿದ್ದು, ದೃಢೀಕರಣಕ್ಕೆ ಬೇಕಾದ 60% ಗಿಂತ ಕಡಿಮೆಯಿದೆ.`,
    };
    return templates[lang] || scanResult.simple_explanation || '';
  }
  const foliar = scanResult.foliar_metrics || {};
  const greenPct = Math.round((foliar.green_frac || 0) * 1000) / 10;
  const templates = {
    hi: `रैंडम फॉरेस्ट मॉडल ने पत्ती के रंग और बनावट (लगभग ${greenPct}% हरा भाग) के आधार पर ${loc.crop} में ${loc.name} का ${conf}% विश्वास के साथ मिलान किया।`,
    pa: `ਰੈਂਡਮ ਫੌਰੈਸਟ ਮਾਡਲ ਨੇ ਪੱਤੇ ਦੇ ਰੰਗ ਤੇ ਬਣਤਰ (${greenPct}% ਹਰਾ ਭਾਗ) ਦੇ ਆਧਾਰ ਤੇ ${loc.crop} ਵਿੱਚ ${loc.name} ਨਾਲ ${conf}% ਮੇਲ ਦਿਖਾਇਆ।`,
    te: `ఆకు రంగు మరియు ఆకృతి (${greenPct}% ఆకుపచ్చ భాగం) ఆధారంగా ${loc.crop} లో ${loc.name} కు ${conf}% విశ్వాసంతో సరిపోలింది.`,
    ta: `இலை நிறம் மற்றும் அமைப்பின் (${greenPct}% பச்சைப் பகுதி) அடிப்படையில் ${loc.crop} பயிரில் ${loc.name} ${conf}% நம்பிக்கையுடன் பொருந்தியது.`,
    mr: `पानांचा रंग व रचनेनुसार (${greenPct}% हिरवा भाग) ${loc.crop} मध्ये ${loc.name} शी ${conf}% जुळणी आढळली.`,
    gu: `પાંદડાના રંગ અને રચના (${greenPct}% લીલો ભાગ) મુજબ ${loc.crop} માં ${loc.name} સાથે ${conf}% મેળ મળ્યો.`,
    kn: `ಎಲೆಯ ಬಣ್ಣ ಮತ್ತು ವಿನ್ಯಾಸದ (${greenPct}% ಹಸಿರು ಭಾಗ) ಆಧಾರದ ಮೇಲೆ ${loc.crop} ಬೆಳೆಯಲ್ಲಿ ${loc.name} ಗೆ ${conf}% ಹೊಂದಾಣಿಕೆ ಕಂಡುಬಂದಿದೆ.`,
  };
  return templates[lang] || scanResult.simple_explanation || '';
}

export function translateSafeNextSteps(lang, scanResult) {
  if (!scanResult) return [];
  if (scanResult.status === 'inconclusive') {
    return INCONCLUSIVE_NEXT_STEPS_I18N[lang] || scanResult.safe_next_steps || INCONCLUSIVE_NEXT_STEPS_I18N.en;
  }
  if (lang === 'en' && Array.isArray(scanResult.safe_next_steps) && scanResult.safe_next_steps.length > 0) {
    return scanResult.safe_next_steps;
  }
  const loc = translateDiseaseInfo(lang, scanResult.predicted_class, scanResult);
  return [loc.guidance].filter(Boolean);
}

export function formatLocalizedXaiSummary(lang, recData) {
  if (!recData) return '';
  const crop = translateCropName(lang, recData.recommended_crop);
  const conf = recData.confidence_percent ?? Math.round((recData.confidence || 0) * 1000) / 10;
  const xai = recData.xai || {};
  const contribs = (xai.feature_contributions || []).slice(0, 2);
  const top1 = contribs[0] ? `${translateFeatureName(lang, contribs[0].feature)} (${contribs[0].input_value})` : translateFeatureName(lang, xai.top_driving_factor);
  const top2 = contribs[1] ? `${translateFeatureName(lang, contribs[1].feature)} (${contribs[1].input_value})` : '';
  const drivers = top2 ? `${top1}, ${top2}` : top1;
  const runner = recData.top_3_crops?.[1];
  const runnerCrop = runner ? translateCropName(lang, runner.crop) : '';
  const runnerConf = runner?.confidence_percent ?? '';

  const templates = {
    en: `Trained Random Forest matched ${crop} (${conf}%). Strongest model signals: ${drivers}.${runner ? ` Next closest: ${runnerCrop} (${runnerConf}%).` : ''} Note: contributions show statistical model associations, not proven causation.`,
    hi: `प्रशिक्षित रैंडम फॉरेस्ट मॉडल ने ${crop} (${conf}%) को सर्वोत्तम बताया। मुख्य कारक: ${drivers}।${runner ? ` अगला विकल्प: ${runnerCrop} (${runnerConf}%)।` : ''} नोट: यह मॉडल के सांख्यिकीय पैटर्न को दर्शाता है।`,
    pa: `ਰੈਂਡਮ ਫੌਰੈਸਟ ਮਾਡਲ ਨੇ ${crop} (${conf}%) ਦੀ ਸਿਫ਼ਾਰਸ਼ ਕੀਤੀ। ਮੁੱਖ ਸੰਕੇਤ: ${drivers}।${runner ? ` ਦੂਜਾ ਵਿਕਲਪ: ${runnerCrop} (${runnerConf}%)।` : ''} ਨੋਟ: ਇਹ ਮਾਡਲ ਦੇ ਅੰਕੜਾ ਸਬੰਧ ਦਰਸਾਉਂਦੇ ਹਨ।`,
    te: `రాండమ్ ఫారెస్ట్ మోడల్ ${crop} (${conf}%) ను సిఫార్సు చేసింది. ప్రధాన అంశాలు: ${drivers}.${runner ? ` తదుపరి ఎంపిక: ${runnerCrop} (${runnerConf}%).` : ''} గమనిక: ఇవి మోడల్ గణాంక నమూనాలు మాత్రమే.`,
    ta: `ரேண்டம் ஃபாரஸ்ட் மாதிரி ${crop} (${conf}%) ஐப் பரிந்துரைத்தது. முக்கிய காரணிகள்: ${drivers}.${runner ? ` அடுத்த தேர்வு: ${runnerCrop} (${runnerConf}%).` : ''} குறிப்பு: இவை புள்ளிவிவர மாதிரி தொடர்புகள் மட்டுமே.`,
    mr: `रँडम फॉरेस्ट मॉडेलने ${crop} (${conf}%) सुचवले आहे. मुख्य घटक: ${drivers}.${runner ? ` पुढील पर्याय: ${runnerCrop} (${runnerConf}%).` : ''} टीप: हे मॉडेलमधील सांख्यिकीय संबंध दर्शवतात.`,
    gu: `રેન્ડમ ફોરેસ્ટ મોડેલે ${crop} (${conf}%) ની ભલામણ કરી છે. મુખ્ય પરિબળો: ${drivers}.${runner ? ` આગલો વિકલ્પ: ${runnerCrop} (${runnerConf}%).` : ''} નોંધ: આ મોડેલના આંકડાકીય સંબંધો દર્શાવે છે.`,
    kn: `ತರಬೇತಿ ಪಡೆದ ರಾಂಡಮ್ ಫಾರೆಸ್ಟ್ ಮಾದರಿಯು ${crop} (${conf}%) ಅನ್ನು ಅತ್ಯುತ್ತಮ ಎಂದು ಸೂಚಿಸಿದೆ. ಪ್ರಮುಖ ಅಂಶಗಳು: ${drivers}.${runner ? ` ಮುಂದಿನ ಆಯ್ಕೆ: ${runnerCrop} (${runnerConf}%).` : ''} ಗಮನಿಸಿ: ಇವು ಮಾದರಿಯ ಅಂಕಿಅಂಶ ಸಂಬಂಧಗಳನ್ನು ಮಾತ್ರ ತೋರಿಸುತ್ತವೆ.`,
  };
  return templates[lang] || templates.en;
}

export function formatLocalizedYieldSummary(lang, yieldPred) {
  if (!yieldPred?.available) return '';
  const crop = translateCropName(lang, yieldPred.crop_name);
  const perHa = yieldPred.predicted_yield_t_ha;
  const total = yieldPred.total_farm_yield_tonnes;
  const area = yieldPred.farm_size_hectares;
  const irr = translateIrrigation(lang, yieldPred.irrigation_method);

  const templates = {
    en: `Baseline Random Forest Regressor estimate for ${crop} (${irr}): ${perHa} t/ha, or ${total} tonnes across ${area} ha. Based on baseline agronomic yield curves, not local district trials.`,
    hi: `${crop} (${irr}) के लिए आधारभूत मॉडल अनुमान: ${perHa} टन/हेक्टेयर, या ${area} हेक्टेयर में लगभग ${total} टन। यह आधारभूत उपज वक्रों पर आधारित है, स्थानीय खेत सर्वेक्षण पर नहीं।`,
    pa: `${crop} (${irr}) ਲਈ ਬੇਸਲਾਈਨ ਮਾਡਲ ਅਨੁਮਾਨ: ${perHa} ਟਨ/ਹੈਕਟੇਅਰ, ਜਾਂ ${area} ਹੈਕਟੇਅਰ ਵਿੱਚ ${total} ਟਨ। ਇਹ ਬੇਸਲਾਈਨ ਝਾੜ ਵਕਰਾਂ ਤੇ ਅਧਾਰਤ ਹੈ, ਸਥਾਨਕ ਸਰਵੇਖਣ ਤੇ ਨਹੀਂ।`,
    te: `${crop} (${irr}) కోసం బేస్‌లైన్ అంచనా: ${perHa} టన్నులు/హెక్టారు, లేదా ${area} హెక్టార్లలో ${total} టన్నులు. ఇది బేస్‌లైన్ వక్రాలపై ఆధారపడి ఉంది.`,
    ta: `${crop} (${irr}) க்கான அடிப்படை மதிப்பீடு: ${perHa} டன்/ஹெக்டேர், அல்லது ${area} ஹெக்டேரில் ${total} டன். இது அடிப்படை தரவை மட்டுமே அடிப்படையாகக் கொண்டது.`,
    mr: `${crop} (${irr}) साठी मूलभूत अंदाज: ${perHa} टन/हेक्टर, किंवा ${area} हेक्टरमध्ये ${total} टन. हा मूलभूत डेटावर आधारित अंदाज आहे.`,
    gu: `${crop} (${irr}) માટે બેઝલાઇન અંદાજ: ${perHa} ટન/હેક્ટર, અથવા ${area} હેક્ટરમાં ${total} ટન. આ બેઝલાઇન ડેટા પર આધારિત છે.`,
    kn: `${crop} (${irr}) ಗಾಗಿ ಮೂಲ ಇಳುವರಿ ಅಂದಾಜು: ಪ್ರತಿ ಹೆಕ್ಟೇರ್‌ಗೆ ${perHa} ಟನ್, ಅಥವಾ ${area} ಹೆಕ್ಟೇರ್‌ನಲ್ಲಿ ${total} ಟನ್. ಇದು ಮೂಲ ಕೃಷಿ ಇಳುವರಿ ವಕ್ರರೇಖೆಗಳ ಮೇಲೆ ಆಧಾರಿತವಾಗಿದೆ, ಸ್ಥಳೀಯ ಸಮೀಕ್ಷೆಯಲ್ಲ.`,
  };
  return templates[lang] || templates.en;
}

export function formatLocalizedSummary(lang, recData) {
  return formatLocalizedXaiSummary(lang, recData);
}
