import { Text, View } from 'react-native';

type Props = { titulo: string };

export function TituloDaArea({ titulo }: Props) {
  return (
    <View>
      <Text accessibilityRole="header" aria-level={1}>
        {titulo}
      </Text>
    </View>
  );
}
