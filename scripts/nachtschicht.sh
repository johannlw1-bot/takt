#!/bin/bash
# Autonomous night shift: runs fresh headless Claude Code rounds on the `nachtschicht` branch until
# STOP_AT, then one last round for the morning report and the draft PR. See NACHTSCHICHT.md.
#
#   caffeinate -ims ./scripts/nachtschicht.sh
#
# Settings (environment variables):
#   STOP_AT            local stop time HH:MM (default 07:30; a time already past today means tomorrow)
#   MODEL              model for the rounds (default: Claude Code's default model)
#   ROUND_TIMEOUT_MIN  a round that runs longer is killed (default 90)
#   MAX_FAILS          consecutive failed rounds before giving up (default 8)
#   ROUND_PROMPT / FINAL_PROMPT  override the prompts (only for testing the script)
#
# Permissions: --permission-mode auto (the auto mode classifier decides each action) together with
# --permission-prompts none (whatever would need a human is denied, never waits). Never bypass.

set -u

REPO="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO" || exit 1

BRANCH="nachtschicht"
STOP_AT="${STOP_AT:-07:30}"
MODEL="${MODEL:-}"
ROUND_TIMEOUT_MIN="${ROUND_TIMEOUT_MIN:-90}"
MAX_FAILS="${MAX_FAILS:-8}"
PAUSE_OK=30
PAUSE_ERR=120
PAUSE_LIMIT=900
LOG_DIR="$REPO/logs/nachtschicht"

ROUND_PROMPT="${ROUND_PROMPT:-Lies NACHTSCHICHT.md, CLAUDE.md, docs/DESIGN.md, NACHTLOG.md und git log -20. Erledige genau EINE nächste Aufgabe nach den Regeln in NACHTSCHICHT.md, inkl. Tests, Screenshots, Commit, Push und Log-Eintrag. Dann beenden.}"
FINAL_PROMPT="${FINAL_PROMPT:-Schreibe MORGENBERICHT.md und öffne den Draft-PR nachtschicht → main, wie in NACHTSCHICHT.md beschrieben.}"
REPAIR_PROMPT="Lies NACHTSCHICHT.md, CLAUDE.md und NACHTLOG.md. Der Arbeitsbaum auf dem Branch nachtschicht ist nicht sauber, vermutlich wurde die vorige Runde abgebrochen (Nutzungslimit, Zeitlimit oder Fehler). Sieh dir git status und git diff an. Lässt sich die angefangene Arbeit in wenigen Schritten fertigstellen und sind danach build, lint und Tests grün: fertigstellen, committen, pushen, NACHTLOG-Eintrag. Sonst nichts verwerfen, sondern mit git stash push -u -m \"nachtschicht: abgebrochene Runde\" sichern und das im NACHTLOG notieren (committen, pushen). Am Ende muss der Arbeitsbaum sauber sein. Dann beenden."

mkdir -p "$LOG_DIR"
LOOP_LOG="$LOG_DIR/loop.log"

# --- output -----------------------------------------------------------------------------------

say() {
  local line
  line="$(date '+%H:%M:%S')  $*"
  printf '%s\n' "$line"
  printf '%s\n' "$line" >>"$LOOP_LOG"
}

fmt_time() { date -r "$1" '+%H:%M'; }

# --- stop time --------------------------------------------------------------------------------

if ! [[ "$STOP_AT" =~ ^([01]?[0-9]|2[0-3]):[0-5][0-9]$ ]]; then
  echo "STOP_AT muss HH:MM sein, war: $STOP_AT" >&2
  exit 1
fi
today="$(date '+%Y-%m-%d')"
STOP_EPOCH="$(date -j -f '%Y-%m-%d %H:%M:%S' "$today $STOP_AT:00" '+%s')"
if [ "$STOP_EPOCH" -le "$(date '+%s')" ]; then
  # Started in the evening: the stop time is tomorrow morning (-v+1d is DST-safe).
  STOP_EPOCH="$(date -j -v+1d -f '%Y-%m-%d %H:%M:%S' "$today $STOP_AT:00" '+%s')"
fi

# --- child process handling -------------------------------------------------------------------

CHILD=""
WATCHDOG=""
cleanup() {
  [ -n "$WATCHDOG" ] && { pkill -P "$WATCHDOG" 2>/dev/null; kill "$WATCHDOG" 2>/dev/null; }
  [ -n "$CHILD" ] && kill -TERM "$CHILD" 2>/dev/null
  say "Abgebrochen (Strg-C). Laufende Runde beendet."
  exit 130
}
trap cleanup INT TERM

# run_claude PROMPT LOGFILE -> exit code of claude
run_claude() {
  local args=(-p "$1" --permission-mode auto --permission-prompts none
    --output-format stream-json --verbose)
  [ -n "$MODEL" ] && args+=(--model "$MODEL")
  claude "${args[@]}" </dev/null >"$2" 2>&1 &
  CHILD=$!
  (
    sleep $((ROUND_TIMEOUT_MIN * 60))
    echo "[nachtschicht] Runde nach $ROUND_TIMEOUT_MIN min abgebrochen" >>"$2"
    kill -TERM "$CHILD" 2>/dev/null
  ) &
  WATCHDOG=$!
  wait "$CHILD"
  local rc=$?
  pkill -P "$WATCHDOG" 2>/dev/null
  kill "$WATCHDOG" 2>/dev/null
  wait "$WATCHDOG" 2>/dev/null
  CHILD=""
  WATCHDOG=""
  return $rc
}

# --- usage limit detection --------------------------------------------------------------------

# reset_epoch LOGFILE -> prints the epoch when the usage limit resets, or nothing
reset_epoch() {
  local log="$1" text epoch hour min ampm day
  # 1. The structured event Claude Code emits when a request is rejected by the rate limit.
  epoch="$(jq -Rr 'fromjson? | select(.type == "rate_limit_event")
    | .rate_limit_info | select(.status == "rejected") | .resetsAt // empty' "$log" 2>/dev/null | tail -1)"
  if [[ "$epoch" =~ ^[0-9]{10}$ ]]; then echo "$epoch"; return; fi
  text="$(failure_text "$log")"
  # 2. "...limit reached|1765400000"
  epoch="$(printf '%s' "$text" | grep -oE 'limit reached\|[0-9]{10}' | grep -oE '[0-9]{10}' | tail -1)"
  if [ -n "$epoch" ]; then echo "$epoch"; return; fi
  # 3. "resets 3am", "resets at 3:30 pm", "resets 14:00"
  local m
  m="$(printf '%s' "$text" | grep -oiE 'resets? (at )?[0-9]{1,2}(:[0-9]{2})? ?([ap]m)?' | tail -1)"
  [ -z "$m" ] && return
  hour="$(printf '%s' "$m" | grep -oE '[0-9]{1,2}' | head -1)"
  min="$(printf '%s' "$m" | grep -oE ':[0-9]{2}' | tr -d ':')"
  ampm="$(printf '%s' "$m" | grep -oiE '[ap]m$' | tr '[:upper:]' '[:lower:]')"
  min="${min:-00}"
  hour=$((10#$hour))
  [ "$ampm" = "pm" ] && [ "$hour" -lt 12 ] && hour=$((hour + 12))
  [ "$ampm" = "am" ] && [ "$hour" -eq 12 ] && hour=0
  [ "$hour" -gt 23 ] && return
  day="$(date '+%Y-%m-%d')"
  epoch="$(date -j -f '%Y-%m-%d %H:%M:%S' "$day $hour:$min:00" '+%s' 2>/dev/null)" || return
  if [ "$epoch" -le "$(date '+%s')" ]; then
    epoch="$(date -j -v+1d -f '%Y-%m-%d %H:%M:%S' "$day $hour:$min:00" '+%s')"
  fi
  echo "$epoch"
}

# The parts of a round's log that describe why it failed: the result text and non-JSON lines.
failure_text() {
  jq -Rr 'fromjson? | select(.type == "result") | (.result // "") + " " + (.subtype // "")' "$1" 2>/dev/null
  grep -v '^{' "$1" | tail -20
}

is_limit() {
  [ -n "$(reset_epoch "$1")" ] && return 0
  failure_text "$1" | grep -qiE 'usage limit|rate.?limit|limit reached|hit your limit|limit will reset|resets? (at )?[0-9]'
}

# --- one attempt ------------------------------------------------------------------------------

# attempt LABEL PROMPT -> 0 ok, 1 error, 2 usage limit (SLEEP_UNTIL set)
SLEEP_UNTIL=0
LAST_LOG=""
attempt() {
  local label="$1" prompt="$2" log head_before rc started secs res is_error turns subject
  log="$LOG_DIR/$(date '+%Y-%m-%d_%H-%M-%S')_${label// /_}.log"
  LAST_LOG="$log"
  head_before="$(git rev-parse HEAD)"
  started="$(date '+%s')"
  say "$label  läuft …  (Log: ${log#"$REPO"/})"
  run_claude "$prompt" "$log"
  rc=$?
  secs=$(( $(date '+%s') - started ))
  res="$(jq -Rc 'fromjson? | select(.type == "result")' "$log" 2>/dev/null | tail -1)"
  is_error="$(printf '%s' "$res" | jq -r '.is_error // true' 2>/dev/null)"
  turns="$(printf '%s' "$res" | jq -r '.num_turns // "?"' 2>/dev/null)"

  # A round should push itself; push whatever it committed but did not push.
  if [ "$(git rev-parse --abbrev-ref HEAD)" = "$BRANCH" ] &&
    [ -n "$(git log "origin/$BRANCH..HEAD" --oneline 2>/dev/null)" ]; then
    git push -q origin "$BRANCH" 2>>"$LOOP_LOG" && say "$label  Nachgepusht."
  fi

  if [ "$(git rev-parse HEAD)" != "$head_before" ]; then
    subject="$(git log -1 --format='%h %s')"
  else
    subject="kein neuer Commit"
  fi

  if [ "$rc" -eq 0 ] && [ "$is_error" = "false" ]; then
    say "$label  OK      $((secs / 60)) min · $turns Schritte · $subject"
    return 0
  fi
  if is_limit "$log"; then
    local r
    r="$(reset_epoch "$log")"
    if [ -n "$r" ] && [ "$r" -gt "$(date '+%s')" ] && [ "$r" -lt $(( $(date '+%s') + 86400 )) ]; then
      SLEEP_UNTIL=$((r + 120))
    else
      SLEEP_UNTIL=$(( $(date '+%s') + PAUSE_LIMIT ))
    fi
    say "$label  LIMIT   Nutzungslimit erreicht, schlafe bis $(fmt_time "$SLEEP_UNTIL") · $subject"
    return 2
  fi
  say "$label  FEHLER  Exit $rc nach $((secs / 60)) min · $subject"
  failure_text "$log" | tr '\n' ' ' | cut -c1-200 | sed 's/^/          /' | while read -r l; do say "$l"; done
  return 1
}

sleep_until() {
  local s=$(( $1 - $(date '+%s') ))
  [ "$s" -gt 0 ] && sleep "$s"
}

# Ensure the branch is checked out and clean. Sets TREE_STATE to ok, dirty or wrong.
TREE_STATE=ok
check_tree() {
  local cur
  cur="$(git rev-parse --abbrev-ref HEAD)"
  if [ "$cur" != "$BRANCH" ]; then
    TREE_STATE=wrong
    say "Prüfung  Falscher Branch ($cur) statt $BRANCH, Runde abgebrochen."
    if [ -z "$(git status --porcelain)" ] && git switch -q "$BRANCH" 2>>"$LOOP_LOG"; then
      say "Prüfung  Zurück auf $BRANCH gewechselt."
      TREE_STATE=ok
    fi
    return
  fi
  if [ -n "$(git status --porcelain)" ]; then
    TREE_STATE=dirty
    say "Prüfung  Arbeitsbaum nicht sauber, Runde abgebrochen:"
    git status --porcelain | head -8 | while read -r l; do say "          $l"; done
    return
  fi
  TREE_STATE=ok
}

# Writes a note to NACHTLOG.md and commits only that file.
nachtlog_note() {
  printf '\n### %s – Nachtschicht-Skript\n%s\n' "$(date '+%Y-%m-%d %H:%M')" "$1" >>NACHTLOG.md
  if [ "$(git rev-parse --abbrev-ref HEAD)" = "$BRANCH" ]; then
    git commit -q -m "Night shift: script note in NACHTLOG" -- NACHTLOG.md 2>>"$LOOP_LOG" &&
      git push -q origin "$BRANCH" 2>>"$LOOP_LOG"
  fi
}

# --- main loop --------------------------------------------------------------------------------

command -v claude >/dev/null || { echo "claude nicht gefunden" >&2; exit 1; }
command -v jq >/dev/null || { echo "jq nicht gefunden" >&2; exit 1; }

say "Nachtschicht startet in $REPO"
say "Stoppzeit $(date -r "$STOP_EPOCH" '+%a %H:%M') · Modell ${MODEL:-Standard} · Zeitlimit pro Runde $ROUND_TIMEOUT_MIN min"

round=0
fails=0
gave_up=0
while [ "$(date '+%s')" -lt "$STOP_EPOCH" ]; do
  round=$((round + 1))
  label="$(printf 'Runde %02d' "$round")"
  check_tree
  if [ "$TREE_STATE" = "dirty" ]; then
    label="$label-reparatur"
    prompt="$REPAIR_PROMPT"
  elif [ "$TREE_STATE" = "wrong" ]; then
    fails=$((fails + 1))
    prompt=""
  else
    prompt="$ROUND_PROMPT"
  fi

  if [ -n "$prompt" ]; then
    attempt "$label" "$prompt"
    case $? in
      0) fails=0 ;;
      2) sleep_until "$SLEEP_UNTIL"; continue ;;
      *) fails=$((fails + 1)) ;;
    esac
  fi

  if [ "$fails" -ge "$MAX_FAILS" ]; then
    say "STOPP    $fails Fehler in Folge ohne Erfolg. Nachtschicht beendet."
    nachtlog_note "Das Skript hat nach $fails fehlgeschlagenen Runden in Folge aufgehört (Runde $round). Letztes Log: \`${LAST_LOG#"$REPO"/}\`."
    gave_up=1
    break
  fi
  if [ "$fails" -gt 0 ]; then
    say "Pause    $((PAUSE_ERR / 60)) min nach Fehler ($fails/$MAX_FAILS)"
    sleep "$PAUSE_ERR"
  else
    sleep "$PAUSE_OK"
  fi
done

if [ "$gave_up" -eq 1 ]; then
  exit 1
fi

# --- final round: morning report and draft PR -------------------------------------------------

say "Stoppzeit erreicht nach $round Runden. Letzte Runde: Morgenbericht und Draft-PR."
for try in 1 2 3; do
  check_tree
  if [ "$TREE_STATE" = "dirty" ]; then
    attempt "Abschluss-reparatur" "$REPAIR_PROMPT"
  fi
  attempt "Abschluss" "$FINAL_PROMPT"
  case $? in
    0) break ;;
    2) sleep_until "$SLEEP_UNTIL" ;;
    *) [ "$try" -lt 3 ] && sleep "$PAUSE_ERR" ;;
  esac
done
say "Nachtschicht fertig. Guten Morgen!"
