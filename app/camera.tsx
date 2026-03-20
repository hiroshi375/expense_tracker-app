import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Button, Text, View } from "react-native";

// ★ 修正ポイント
import { generateClient, post } from "aws-amplify/api";

const client = generateClient();

// GraphQL
const createExpense = `
mutation CreateExpense($input: CreateExpenseInput!) {
  createExpense(input: $input) {
    id
    title
    amount
  }
}
`;

export default function CameraScreen() {
  const cameraRef = useRef<any>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [loading, setLoading] = useState(false);

  if (!permission) return <Text>確認中...</Text>;
  if (!permission.granted) {
    return <Button title="カメラ許可" onPress={requestPermission} />;
  }

  async function takePhoto() {
    if (!cameraRef.current) return;

    setLoading(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
      });

      // 型定義
      type ReceiptResponse = {
        parsed: {
          shop: string;
          amount: number;
        };
      };

      // ★ REST API呼び出し（修正済）
      const resRaw = await post({
        apiName: "receiptApi",
        path: "/parse",
        options: {
          body: {
            image: photo.base64,
          },
        },
      });

      // ★ 型キャスト
      const res = resRaw as unknown as ReceiptResponse;
      const parsed = res.parsed;

      // ★ GraphQL保存
      await client.graphql({
        query: createExpense,
        variables: {
          input: {
            title: parsed.shop || "不明",
            amount: parsed.amount || 0,
          },
        },
      });

      router.back();
    } catch (e) {
      console.log(e);
    }

    setLoading(false);
  }

  return (
    <View style={{ flex: 1 }}>
      <CameraView ref={cameraRef} style={{ flex: 1 }} />
      <Button title={loading ? "処理中..." : "撮影"} onPress={takePhoto} />
    </View>
  );
}
