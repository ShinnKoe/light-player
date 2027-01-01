package com.lightplayer.app
import android.app.*
import android.content.Intent

/** Giữ app sống khi chạy nền, kèm nút điều khiển trên thông báo. */
class PlayService : Service() {
    override fun onBind(i: Intent?) = null
    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        i?.action?.let { MainActivity.command?.invoke(it) }
        getSystemService(NotificationManager::class.java)
            .createNotificationChannel(NotificationChannel("play", "Phát nền", NotificationManager.IMPORTANCE_LOW))
        val n = Notification.Builder(this, "play").setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("LightPlayer đang chạy nền")
            .setContentIntent(PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
        for ((a, label) in listOf("prev" to "Trước", "toggle" to "Phát/Dừng", "next" to "Sau"))
            n.addAction(Notification.Action.Builder(null, label, PendingIntent.getService(this, a.hashCode(),
                Intent(this, PlayService::class.java).setAction(a), PendingIntent.FLAG_IMMUTABLE)).build())
        startForeground(1, n.build())
        return START_NOT_STICKY
    }
}
