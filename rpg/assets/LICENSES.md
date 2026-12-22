# SAFETY HERO 리소스 출처·라이선스

## 1. 현재 게임에 사용 중인 리소스

| 파일 | 내용 | 출처 | 비고 |
|---|---|---|---|
| assets/characters/character_sprites.png | 안전관리자·근로자·작업반장 3D 스프라이트 원본 (3행×4방향) | 사용자(안전보건팀) 제공 | 원본 보관용 |
| assets/characters/player·worker·foreman.png/.webp | 위 원본에서 방향별로 분리한 투명 이미지 | tools/slice-sprites.py 로 생성 | |
| assets/characters/frames/*.png | 256×256 개별 방향 프레임 | 위와 같음 | |
| img/map_fab.png/.webp | 현장 본부 배경 지도 | 사용자 제공 | |
| img/nayongi-*.jpg | 나용이 캐릭터 포즈 | 사용자 제공 (SK에코플랜트 캐릭터) | 원본 디자인 변경 금지 |
| img/logo.png | SK에코플랜트 로고 (배경 제거) | 사용자 제공 | |
| lib/paho-mqtt.min.js | Eclipse Paho MQTT JavaScript 클라이언트 | Eclipse Foundation | EPL-2.0 / EDL-1.0 |
| 효과음·배경음악 | Web Audio로 실시간 합성 | 직접 제작(코드) | 외부 음원 없음 |

외부 서버 이미지 주소는 직접 연결하지 않으며, 모든 리소스는 이 폴더 안에 저장되어 있습니다.

## 2. 검토했지만 아직 적용하지 않은 외부 리소스 (2026-12-18 확인)

작업 환경의 네트워크 정책상 아래 사이트에서 파일을 내려받을 수 없어 적용하지 않았습니다. 우회 다운로드는 하지 않았습니다.
모두 3D 모델(GLB/FBX 등) 형식이라, 2D 게임에 쓰려면 Blender 등으로 같은 카메라 각도·조명의 스프라이트로 렌더링해야 합니다.

| 리소스 | 라이선스 | 가격 | 출처 표시 | 비고 |
|---|---|---|---|---|
| polymolly.dev — Construction Worker F | Poly Molly Free License (상업 사용 포함) | 무료 (일부 애니메이션은 무료 계정 필요) | 불필요 | GLB/FBX/Unity/Godot. 라이선스 원문(polymolly.dev/license) 확인 필요 |
| productioncrate(RenderCrate) — Construction Worker Male | Extended Use License | 페이지에 가격 미표시 (회원/크레딧 여부 확인 필요) | 불필요 | BLEND/FBX, 38MB~625MB. 웹 배포 범위는 이용약관 확인 필요 |
| elesence.itch.io — Construction Worker (low poly, rigged) | 상업 사용·수정 가능, 원본 재배포 금지 | **유료 $2 이상** | 권장(필수 아님) | GLB, 애니메이션 16개 |
| agor2012.itch.io — Handyman Modular | Standard Asset License, 원본 재배포·AI 학습 사용 금지 | **유료 $9 이상** | 권장(필수 아님) | FBX/Unity/Unreal/Blender |
| mint.gg — Construction Site Assets (65종) | **CC0 1.0** | 무료 | 불필요 | GLB, 38종은 1200px 투명 PNG 제공 → **1순위 후보** |
| mint.gg — Construction Equipment (33종) | **CC0 1.0** | 무료 | 불필요 | GLB, 13종 투명 PNG 제공 → **1순위 후보** |
| hanx-games.itch.io — Low Poly Construction Pack | 상업 사용 가능, 원본 재배포 금지 | **유료 $0.99 이상** | 불필요 | GLB/FBX/OBJ/blend |
| vinish.dev — Free 3D Construction Models (15종) | **CC BY 4.0** | 무료 | **필요** — 예: "Tracked Excavator" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 (수정 시 "recoloured" 등 명시) | GLB/glTF/OBJ/STL |

유료 리소스는 구매하지 않았습니다.

## SET 13~20 (2026-12-22 사용자 제공, 원본 해상도 1536×1024 그대로 assets/sets/src 에 세트별 보관)
| 파일 | 내용 | 출처 | 게임 적용 |
|---|---|---|---|
| set13_outfits_stand.png | 세트 복장 4종 서 있는 모습(4방향) | 사용자(안전보건팀) 제공 | 원본 보관(걷기 시트의 정지 프레임 사용) |
| set14_patrol_walk.png | 현장 순찰자 복장 걷기 8프레임×4방향 | 사용자 제공 | assets/characters/set_patrol_walk — 세트 완성 시 복장 |
| set15_rescue_walk.png | 비상대응팀 복장 걷기 8프레임×4방향 | 사용자 제공 | assets/characters/set_rescue_walk — 세트 완성 시 복장 |
| set16_smart_walk.png | 스마트 안전 복장 걷기 8프레임×4방향 | 사용자 제공 | assets/characters/set_smart_walk — 세트 완성 시 복장 |
| set17_nayong_myth_walk.png | 나용이 망토 갑옷 걷기 8프레임×4방향 | 사용자 제공 | assets/nayong/nayong_myth_walk — 나용이 수호신 세트 완성 시 |
| set18_set_item_icons.png | 세트 아이템 아이콘 4줄×6칸 | 사용자 제공 | assets/sets/icons — 장비 목록·부위 칸·획득 카드 |
| set19_set_effects.png | 방패·마법진·날개 효과 4줄×4프레임 | 사용자 제공 | assets/sets/fx_* — 보호막·+15강 마법진·수호신 날개 |
| set20_nayong_outfits.png | 나용이 복장 3종(기사·스마트·수호신) | 사용자 제공 | assets/sets/nayong_* — 세트 완성 연출 |
| SET 21 | — | **미수령** | — |
