export default function handler(req,res){
 const arCountries=new Set(['PS','JO','EG','SA','AE','QA','KW','BH','OM','YE','LB','SY','IQ','MA','DZ','TN','LY','SD','MR','SO','DJ','KM']);
 const country=String(req.headers['x-vercel-ip-country']||'').toUpperCase();
 const fallback=String(req.headers['accept-language']||'').toLowerCase().startsWith('ar');
 res.setHeader('Cache-Control','private, no-store');res.status(200).json({language:country?arCountries.has(country)?'ar':'en':fallback?'ar':'en'});
}
