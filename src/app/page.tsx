import UploadZone from '@/components/UploadZone';

export default function HomePage() {
  return (
    <div className="container page">
      <h1 className="page-title">Upload Screenshot</h1>
      <p className="page-subtitle">
        Drop your screen time screenshot and we&apos;ll extract the data.
      </p>
      <UploadZone />
    </div>
  );
}
