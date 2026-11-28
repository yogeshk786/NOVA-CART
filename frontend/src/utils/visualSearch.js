let cachedModel = null;

async function loadMobileNet() {
  if (cachedModel) return cachedModel;
  const tf = await import('@tensorflow/tfjs');
  await tf.ready();
  const mobilenet = await import('@tensorflow-models/mobilenet');
  cachedModel = await mobilenet.load({ version: 2, alpha: 0.5 });
  return cachedModel;
}

export async function detectProductKeywords(imageFile) {
  const objectUrl = URL.createObjectURL(imageFile);

  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = objectUrl;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });

    const model = await loadMobileNet();
    const predictions = await model.classify(img, 3);

    const rawLabels = predictions
      .filter((p) => p.probability >= 0.15)
      .flatMap((p) => p.className.split(',').map((s) => s.trim().toLowerCase()));

    const uniqueKeywords = [...new Set(rawLabels)].slice(0, 4);

    return {
      topLabel: predictions[0]?.className?.split(',')[0]?.trim() || 'item',
      confidence: Math.round((predictions[0]?.probability || 0) * 100),
      keywords: uniqueKeywords,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
