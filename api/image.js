export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed - استخدم POST فقط' });
    }

    try {
        const { prompt } = req.body || {};

        if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
            return res.status(400).json({ error: 'يرجى كتابة وصف للصورة.' });
        }

        const apiKey = process.env.GEMINI_API_KEY;
        const imageModel = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image';

        if (!apiKey) {
            return res.status(500).json({
                error: 'مفتاح GEMINI_API_KEY غير موجود في Environment Variables داخل Vercel.'
            });
        }

        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${imageModel}:generateContent?key=${apiKey}`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt.trim() }] }],
                generationConfig: {
                    responseModalities: ['IMAGE', 'TEXT']
                }
            })
        });

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({
                error: data?.error?.message || `HTTP ${response.status}`
            });
        }

        const parts = data?.candidates?.[0]?.content?.parts || [];
        const imagePart = parts.find(p => p.inlineData && p.inlineData.data);

        if (!imagePart) {
            return res.status(500).json({
                error: 'لم يقم الموديل بإرجاع صورة. جرب وصفاً آخر.'
            });
        }

        const mimeType = imagePart.inlineData.mimeType || 'image/png';
        const imageUrl = `data:${mimeType};base64,${imagePart.inlineData.data}`;

        return res.status(200).json({ imageUrl });

    } catch (error) {
        console.error('Image API Error:', error);
        return res.status(500).json({ error: 'حدث خطأ داخلي أثناء توليد الصورة.' });
    }
}
