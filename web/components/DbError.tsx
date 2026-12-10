export default function DbError({ message }: { message: string }) {
  return (
    <div className="card">
      <div className="card-title">DB에 연결하지 못했습니다</div>
      <p style={{ margin: '0 0 8px' }}>
        <code>.env.local</code>의 <code>DATABASE_URL</code>(비밀번호 포함)이 맞는지 확인한 뒤 서버를 다시 시작하세요.
      </p>
      <p className="hint" style={{ margin: 0 }}>
        {message}
      </p>
    </div>
  );
}
