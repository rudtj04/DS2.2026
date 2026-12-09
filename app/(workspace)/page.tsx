import UploadClient from '@/components/UploadClient';

export default function UploadPage() {
  return (
    <>
      <h1 className="page-title">파일 업로드</h1>
      <p className="page-sub">ZIP 파일을 올리면 n8n이 논문 정보를 추출해 DB에 저장합니다.</p>
      <UploadClient />
    </>
  );
}
