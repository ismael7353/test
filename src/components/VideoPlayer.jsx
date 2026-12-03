import { useState } from 'react'
import { useDataSaver } from '../hooks/useDataSaver'

export default function VideoPlayer({ post }) {
  const [error, setError] = useState('')
  const { enabled: dataSaver } = useDataSaver()

  return (
    <div className={`video-frame${post.image_url ? ' has-poster' : ''}`}>
      <video
        className="vid"
        src={post.video_url}
        poster={post.image_url || undefined}
        controls
        playsInline
        preload={dataSaver ? 'none' : 'metadata'}
        aria-label={`Vidéo : ${post.title || 'publication Vendeo'}`}
        onPlay={() => setError('')}
        onError={() => setError('Impossible de charger cette vidéo.')}
      />
      {error && <p className="video-error" role="alert">{error}</p>}
    </div>
  )
}
