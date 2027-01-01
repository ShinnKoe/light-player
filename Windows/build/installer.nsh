!macro customInstall
  CreateDirectory "$APPDATA\LightPlayer\playlists"
  CreateDirectory "$APPDATA\LightPlayer\thumbs"
  CreateDirectory "$APPDATA\LightPlayer\screenshots"
  CreateDirectory "$APPDATA\LightPlayer\covers"
  ; dang ky "Open with" (khong chiem app mac dinh cua nguoi dung)
  WriteRegStr HKCU "Software\Classes\LightPlayer.Media" "" "LightPlayer Media"
  WriteRegStr HKCU "Software\Classes\LightPlayer.Media\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr HKCU "Software\Classes\LightPlayer.Media\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr HKCU "Software\Classes\.mp4\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".mp4" ""
  WriteRegStr HKCU "Software\Classes\.mkv\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".mkv" ""
  WriteRegStr HKCU "Software\Classes\.webm\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".webm" ""
  WriteRegStr HKCU "Software\Classes\.m4v\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".m4v" ""
  WriteRegStr HKCU "Software\Classes\.mov\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".mov" ""
  WriteRegStr HKCU "Software\Classes\.avi\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".avi" ""
  WriteRegStr HKCU "Software\Classes\.ogv\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".ogv" ""
  WriteRegStr HKCU "Software\Classes\.ogg\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".ogg" ""
  WriteRegStr HKCU "Software\Classes\.mp3\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".mp3" ""
  WriteRegStr HKCU "Software\Classes\.m4a\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".m4a" ""
  WriteRegStr HKCU "Software\Classes\.flac\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".flac" ""
  WriteRegStr HKCU "Software\Classes\.wav\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".wav" ""
  WriteRegStr HKCU "Software\Classes\.opus\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".opus" ""
  WriteRegStr HKCU "Software\Classes\.ts\OpenWithProgids" "LightPlayer.Media" ""
  WriteRegStr HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" ".ts" ""
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro customUnInstall
  DeleteRegKey HKCU "Software\Classes\LightPlayer.Media"
  DeleteRegKey HKCU "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}"
  DeleteRegValue HKCU "Software\Classes\.mp4\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.mkv\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.webm\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.m4v\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.mov\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.avi\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.ogv\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.ogg\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.mp3\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.m4a\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.flac\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.wav\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.opus\OpenWithProgids" "LightPlayer.Media"
  DeleteRegValue HKCU "Software\Classes\.ts\OpenWithProgids" "LightPlayer.Media"
  ; khi cap nhat thi giu nguyen du lieu; go that moi hoi
  ${ifNot} ${isUpdated}
    MessageBox MB_YESNO|MB_ICONQUESTION "Xoa ca du lieu LightPlayer (cai dat, playlist, thumbnail, anh chup, anh bia)?" /SD IDNO IDNO giu
    RMDir /r "$APPDATA\LightPlayer"
    giu:
  ${endIf}
!macroend
