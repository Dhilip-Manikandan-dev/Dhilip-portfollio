"use client";

import React from "react";
import Image from "next/image";
import { Project } from "@/types/project";
import { ArrowUpRight, Layers, Sparkles } from "lucide-react";

interface ProjectCardProps {
  project: Project;
  isActive?: boolean;
  onOpenDetails?: (project: Project) => void;
}

export function isExternalLiveUrl(url?: string): boolean {
  return Boolean(url && !url.includes("example.com"));
}

function formatDisplayHost(project: Project): string {
  if (isExternalLiveUrl(project.liveUrl) && project.liveUrl) {
    try {
      return new URL(project.liveUrl).hostname.replace(/^www\./, "");
    } catch {
      return `${project.id}.app`;
    }
  }
  return `${project.id}.portfolio`;
}

export function ProjectCard({
  project,
  isActive = false,
  onOpenDetails,
}: ProjectCardProps) {
  const hasLiveUrl = isExternalLiveUrl(project.liveUrl);
  const displayHost = formatDisplayHost(project);

  return (
    <article
      aria-hidden={!isActive}
      className="group relative flex flex-col w-full flex-shrink-0 rounded-3xl border border-border/80 bg-card/90 backdrop-blur-xl shadow-2xl overflow-hidden"
    >
      {/* Sleek Device / Browser Window Chrome */}
      <div className="flex items-center justify-between px-4 sm:px-5 py-3 bg-surface-subtle/90 border-b border-border/70">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
        </div>

        <div className="px-3 py-1 rounded-full bg-background/80 border border-border/70 text-[11px] font-mono text-muted-foreground truncate max-w-[180px] sm:max-w-[260px]">
          {displayHost}
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-primary/10 text-primary border border-primary/20">
          <Sparkles className="w-3 h-3" />
          <span>{project.featured ? "Featured" : "Showcase"}</span>
        </span>
      </div>

      {/* Main Visual Showcase Stage */}
      <div className="relative w-full aspect-[16/10] bg-[#0a0f1d] overflow-hidden">
        {project.image ? (
          <Image
            src={project.image}
            alt={`${project.name} project preview`}
            fill
            priority={isActive}
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center text-slate-400">
            <Layers className="w-10 h-10 mb-2 text-indigo-400/60" />
            <span className="text-sm font-medium">{project.name}</span>
          </div>
        )}

        {/* High-contrast bottom glass overlay for metadata */}
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#070b14]/95 via-[#070b14]/60 to-transparent pointer-events-none" />

        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-4 z-10">
          <div className="min-w-0">
            <span className="inline-block text-[10px] font-mono uppercase tracking-wider text-cyan-300 mb-0.5">
              {project.category}
            </span>
            <p className="text-xs sm:text-sm text-slate-200 font-medium line-clamp-1">
              {project.contribution}
            </p>
          </div>

          {hasLiveUrl && project.liveUrl ? (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={isActive ? 0 : -1}
              aria-label={`Visit live site for ${project.name}`}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-primary text-white border border-white/20 backdrop-blur-md text-xs font-medium transition-colors"
            >
              <span>Live</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          ) : (
            onOpenDetails && (
              <button
                type="button"
                tabIndex={isActive ? 0 : -1}
                onClick={() => onOpenDetails(project)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-primary text-white border border-white/20 backdrop-blur-md text-xs font-medium transition-colors cursor-pointer"
              >
                <span>Inspect</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )
          )}
        </div>
      </div>
    </article>
  );
}
