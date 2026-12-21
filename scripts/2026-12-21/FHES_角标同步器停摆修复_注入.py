# -*- coding: utf-8 -*-
"""角标同步器停摆修复：移除 tick() 的 tries>60 clearInterval 上限。
二进制保真（rb/wb），唯一锚点校验 + 基线 md5 校验 + 幂等 guard 前置校验。
"""
import hashlib, os, sys

SRC = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
COPY1 = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.cli_client_fix3.html"
COPY2 = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.cli_after_all.html"
BASE_MD5 = "3fc106cdaace5763138f9b80819be383"
MARK = "FHES_BADGE_SYNC_PERSIST_V1"

OLD = "function tick(){tries++;top();chat();panel();syncChat();syncPanel();if(tries>60)clearInterval(t)}"
NEW = "function tick(){top();chat();panel();syncChat();syncPanel()}/*" + MARK + "*/"


def md5(b):
    return hashlib.md5(b).hexdigest()


def main():
    with open(SRC, "rb") as f:
        raw = f.read()
    if md5(raw) != BASE_MD5:
        sys.exit("ABORT: 真源 md5 非基线 %s（实际 %s）" % (BASE_MD5, md5(raw)))
    s = raw.decode("utf-8")

    # 前置：幂等 guard 必须已存在（本修复依赖它保证持续运行不产生抖动）
    n_guard = s.count("/*FHES_MOBILE_JITTER_FIX_V1*/")
    if n_guard != 2:
        sys.exit("ABORT: 幂等 guard 数=%d（应为2），依赖前提不成立" % n_guard)
    if MARK in s:
        sys.exit("ABORT: 标记 %s 已存在，拒绝重复注入" % MARK)
    if s.count(OLD) != 1:
        sys.exit("ABORT: tick 锚点数=%d（应为1）" % s.count(OLD))
    if "tries>60" not in s:
        sys.exit("ABORT: 未找到 60 次上限")

    out = s.replace(OLD, NEW, 1)
    if out.count(MARK) != 1 or OLD in out:
        sys.exit("ABORT: 替换后校验失败")
    # 目标锚点的 60 次上限须消失；全文其余两处 tries>60 属其他 IIFE，不动
    if s.count("tries>60") != 3 or out.count("tries>60") != 2:
        sys.exit("ABORT: tries>60 计数异常（前=%d 后=%d）" % (s.count("tries>60"), out.count("tries>60")))
    if out.count("/*FHES_MOBILE_JITTER_FIX_V1*/") != 2:
        sys.exit("ABORT: 幂等 guard 被破坏")

    raw2 = out.encode("utf-8")
    with open(SRC, "wb") as f:
        f.write(raw2)
    for c in (COPY1, COPY2):
        with open(c, "wb") as f:
            f.write(raw2)

    print("OK  BASE=%s  NEW=%s  BYTES=%d  (+%d)" % (BASE_MD5, md5(raw2), len(raw2), len(raw2) - len(raw)))
    print("MARK=%s x%d  GUARD x%d  三副本同步完成" % (MARK, out.count(MARK), out.count("/*FHES_MOBILE_JITTER_FIX_V1*/")))


if __name__ == "__main__":
    main()
