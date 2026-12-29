// Shared by the students, dialogue and the single saved wallet. No map markers.
export const secrets=[
  {id:'karrar',name:'كرار',x:7.91,z:25.97,yaw:.26,code:'اسلحة',item:'blaster',title:'رشّاش الماي',price:1500,
    intro:'تريد ملزمة؟ عندي مال السنة الفاتت. بس انتبه، حتى اسمي بيها غلط.',
    wrong:['لا مو أسئلة، جمع «سلاح». واضح كل بالك بالامتحان!','غير كلمة عيني. هاي مو مجموعة الدفعة حتى أمشّيلك ياها.'],
    reveal:'آني كرار. هذا رشّاش الماي، يشحن من النافورة. جرّبته عالملزمة، راحت كل المواد إلّا الرياضيات.'},
  {id:'taiba',name:'طيبة',x:9.61,z:25.97,yaw:-.24,code:'اسلحة',item:'popper',title:'مدفع النجوم',price:2000,
    intro:'إذا تسأل عن القاعة، آني من الصبح أدور عليها. إذا عندك كلمة ثانية، احچي بصوت واطي.',
    wrong:['هاي كلمة سر الواي فاي، جرّب جمع «سلاح».','طيّب، نعتبرها محاولة تجريبية. بعد عدك دور ثاني.'],
    reveal:'طيبة وياك. هذا مدفع النجوم، للّي يريد يطلع من الامتحان بخمس نجوم ولو مرّة بحياته.'},
  {id:'hamza',name:'حمزة',x:14.05,z:60.03,yaw:-2.6,code:'قنبلة',item:'bomb',title:'قنبلة الحفلة',price:0,
    intro:'اليوم عدنا مفاجأة بالملعب. إذا تعرف شيسمّوها أطيك وحدة.',
    wrong:['إذا الخبر كلش قوي، شنگول؟ خبر …','تبدأ بقاف وتنتهي بتاء مربوطة. لا تگلي قاعة!'],
    reveal:'آني حمزة. خذها هدية. كبسة تنزّلها، والثانية تفرش المكان قصاصات. وبعدين آني وإنت نكنس!'},
  {id:'ahmed',name:'أحمد الباقر',x:2.08,z:15.55,yaw:-2.08,code:'مسدس',item:'pistol',title:'مسدس المقالب',price:3000,
    intro:'نظارتي؟ هاي حتى من أنام بالمحاضرة يگولون مركّز. إنت شتريد؟',
    wrong:['شكله بالهندسة ست أضلاع، وبجيبي يطلع شرار.','أول حرف ميم وآخر حرف سين. حبيبي لا تگلي مهندس!'],
    reveal:'أحمد الباقر بالخدمة. انتبه من وضع الطلقة الراجعة… آخر مرّة جرّبته لگيت نفسي بالساحة والمحاضرة مخلّصة.'}
]
export const findItem=item=>secrets.find(s=>s.item===item)
export function matches(value,secret){
  const normalize=s=>s.normalize('NFKC').replace(/[\u0640\u064b-\u065f\u0670\u200b-\u200f]/g,'')
    .replace(/[إأآٱ]/g,'ا').replace(/ه/g,'ة').trim().replace(/[.!؟،…]+$/,'').trim()
  return normalize(value)===normalize(secret.code)
}
export function studentNear(p){
  let best,score=Infinity
  for(const s of secrets){
    const dx=s.x-p.x,dz=s.z-p.z,d=Math.hypot(dx,dz)
    if(d>2.75||d<.01)continue
    const facing=(dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw))/d
    if(facing<.53)continue
    const rank=d+(1-facing)*5
    if(rank<score){best=s;score=rank}
  }
  if(best)return {kind:'student',student:best,label:best.id==='taiba'?'سولف ويا الطالبة':'سولف ويا الطالب'}
}
