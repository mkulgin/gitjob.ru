export async function GET() {
  const body = `# gitjob.ru — open non-commercial IT job board
# Found a vulnerability? Please don't break it — write to the author!
Contact: https://t.me/maximkulgin
Contact: mailto:abuse@gitjob.ru
Preferred-Languages: ru, en
Canonical: https://gitjob.ru/.well-known/security.txt
Policy: https://gitjob.ru/hackers
Expires: 2027-12-31T23:59:59.000Z
`;
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
