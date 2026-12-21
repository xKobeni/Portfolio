import dictionary from 'dictionary-en';

export const dynamic = 'force-static';

export function GET() {
  const decoder = new TextDecoder();
  return Response.json({
    aff: decoder.decode(dictionary.aff),
    dic: decoder.decode(dictionary.dic),
  });
}
