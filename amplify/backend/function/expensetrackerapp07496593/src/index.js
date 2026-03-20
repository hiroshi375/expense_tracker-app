

/**
 * @type {import('@types/aws-lambda').APIGatewayProxyHandler}
 */

const AWS = require("aws-sdk");
const textract = new AWS.Textract();

// Bedrock（例：Claude系）
const bedrock = new AWS.BedrockRuntime({
  region: "ap-northeast-1",
});

exports.handler = async (event) => {
  try {
    // ① 画像をBase64→バイナリ変換
    const params = {
      Document: {
        // eslint-disable-next-line no-undef
        Bytes: Buffer.from(event.image, "base64"),
      },
    };

    // ② OCR
    const result = await textract.detectDocumentText(params).promise();

    // ③ テキスト抽出
    const text = result.Blocks
      .filter(b => b.BlockType === "LINE")
      .map(b => b.Text)
      .join("\n");

    // ④ AIに渡すプロンプト（超重要）
    const prompt = `
以下はレシートのOCR結果です。
店名・合計金額・日付を抽出してJSONで返してください。

ルール：
- 金額は合計（TOTAL）を優先
- 日付はYYYY-MM-DD形式
- 不明な場合はnull

出力形式：
{
  "shop": "...",
  "amount": number,
  "date": "YYYY-MM-DD"
}

OCR:
${text}
`;

    // ⑤ Bedrock呼び出し
    const aiResponse = await bedrock.invokeModel({
      modelId: "anthropic.claude-3-haiku-20240307-v1:0",
      contentType: "application/json",
      accept: "application/json",
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 300,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    }).promise();

    const body = JSON.parse(aiResponse.body.toString());
    const outputText = body.content[0].text;

    // ⑥ JSONとしてパース
    let parsed;
    try {
      parsed = JSON.parse(outputText);
    } catch (e) {
      parsed = {
        shop: null,
        amount: null,
        date: null,
        raw: outputText,
      };
    }

    // ⑦ 結果返却
    return {
      statusCode: 200,
      body: JSON.stringify({
        rawText: text,
        parsed: parsed,
      }),
    };

  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error.message,
      }),
    };
  }
};

