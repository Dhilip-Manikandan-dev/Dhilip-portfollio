"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { projects } from "@/data/projects";
import { Project, ProjectCategory } from "@/types/project";
import { ProjectCard, isExternalLiveUrl } from "@/components/ui/ProjectCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Layers,
  Users,
  X,
} from "lucide-react";

const categories: ProjectCategory[] = [
  "All",
  "Full-Stack Web",
  "Mobile & Cross-Platform",
  "Shopify E-Commerce",
  "Company Websites",
];

const VISIBLE_THUMBS = 3;

export function Projects() {
  const prefersReducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] =
    useState<ProjectCategory>("All");
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [modalProject, setModalProject] = useState<Project | null>(null);

  const leftPanelRef = useRef<HTMLDivElement>(null);
  const hasMountedRef = useRef(false);

  const filteredProjects =
    selectedCategory === "All"
      ? projects
      : projects.filter((p) => p.category === selectedCategory);

  const safeIndex =
    filteredProjects.length > 0
      ? Math.min(activeIndex, filteredProjects.length - 1)
      : 0;
  const activeProject = filteredProjects[safeIndex];

  const thumbStartIndex = Math.max(
    0,
    Math.min(safeIndex, Math.max(0, filteredProjects.length - VISIBLE_THUMBS))
  );

  // Smoothly animate left content whenever active project switches
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    if (prefersReducedMotion || !leftPanelRef.current) {
      return;
    }

    const tween = gsap.fromTo(
      leftPanelRef.current,
      {
        opacity: 0,
        x: slideDirection > 0 ? 18 : -18,
      },
      {
        opacity: 1,
        x: 0,
        duration: 0.42,
        ease: "power3.out",
      }
    );

    return () => {
      tween.kill();
    };
  }, [safeIndex, selectedCategory, slideDirection, prefersReducedMotion]);

  // Close case-study modal on Escape key
  useEffect(() => {
    if (!modalProject) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModalProject(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalProject]);

  const handleSelectCategory = (category: ProjectCategory) => {
    setSlideDirection(1);
    setSelectedCategory(category);
    setActiveIndex(0);
  };

  const handlePrev = () => {
    if (filteredProjects.length <= 1) return;
    setSlideDirection(-1);
    setActiveIndex((prev) =>
      prev <= 0 ? filteredProjects.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    if (filteredProjects.length <= 1) return;
    setSlideDirection(1);
    setActiveIndex((prev) =>
      prev >= filteredProjects.length - 1 ? 0 : prev + 1
    );
  };

  const handleSelectThumb = (index: number) => {
    if (index === safeIndex) return;
    setSlideDirection(index > safeIndex ? 1 : -1);
    setActiveIndex(index);
  };

  const handleShowcaseKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNext();
    }
  };

  const hasLiveUrl = activeProject
    ? isExternalLiveUrl(activeProject.liveUrl)
    : false;

  return (
    <section
      id="projects"
      aria-label="Portfolio Projects"
      className="py-20 md:py-28 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="Featured Work"
          title="Verified Projects &"
          titleAccent="Engineering Solutions"
          description="Explore real production applications across full-stack web platforms, mobile ecosystems, Shopify storefronts, and company websites."
        />

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Project categories"
          className="flex flex-wrap items-center justify-center gap-2 mb-12"
        >
          {categories.map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectCategory(category)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-105"
                    : "bg-card/70 border border-border/80 text-muted-foreground hover:text-foreground hover:bg-accent/40"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* 2-Column Interactive Split Showcase */}
        {activeProject ? (
          <div
            tabIndex={0}
            onKeyDown={handleShowcaseKeyDown}
            aria-label="Project showcase carousel"
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center focus:outline-none"
          >
            {/* LEFT COLUMN: Title, App-Related Question, CTA & Synchronized Small Preview Slider */}
            <div className="lg:col-span-5 flex flex-col">
              <div ref={leftPanelRef} className="space-y-5">
                {/* Category & Index Meta */}
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium bg-primary/10 text-primary border border-primary/25">
                    <Layers className="w-3.5 h-3.5" />
                    {activeProject.category}
                  </span>

                  <span
                    aria-live="polite"
                    className="text-xs font-mono tabular-nums text-muted-foreground px-2.5 py-1 rounded-lg bg-card/70 border border-border/70"
                  >
                    {String(safeIndex + 1).padStart(2, "0")} /{" "}
                    {String(filteredProjects.length).padStart(2, "0")}
                  </span>
                </div>

                {/* Project Title */}
                <h3 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
                  {activeProject.name}
                </h3>

                {/* App-Related Question Callout */}
                {activeProject.appQuestion && (
                  <div className="p-4 rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-500/10 via-card/70 to-cyan-500/5 backdrop-blur-sm">
                    <div className="flex items-start gap-2.5">
                      <HelpCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <p className="text-sm font-medium text-foreground leading-snug">
                        {activeProject.appQuestion}
                      </p>
                    </div>
                  </div>
                )}

                {/* Concise Summary */}
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {activeProject.summary}
                </p>

                {/* Tech Stack Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {activeProject.technologies.slice(0, 5).map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-muted/80 text-muted-foreground border border-border/60"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                {/* Primary "Check Now" CTA + Secondary Details */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {hasLiveUrl && activeProject.liveUrl ? (
                    <a
                      href={activeProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-3 pl-6 pr-2 py-2 rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all cursor-pointer"
                    >
                      <span>Check Now</span>
                      <span className="w-8 h-8 rounded-full bg-slate-950/85 text-white flex items-center justify-center group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setModalProject(activeProject)}
                      className="group inline-flex items-center gap-3 pl-6 pr-2 py-2 rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all cursor-pointer"
                    >
                      <span>Check Now</span>
                      <span className="w-8 h-8 rounded-full bg-slate-950/85 text-white flex items-center justify-center group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </button>
                  )}

                  {hasLiveUrl && (
                    <button
                      type="button"
                      onClick={() => setModalProject(activeProject)}
                      className="px-4 py-2.5 rounded-full border border-border bg-card/70 hover:bg-accent/50 text-xs sm:text-sm font-medium text-foreground transition-colors cursor-pointer"
                    >
                      Case Study
                    </button>
                  )}
                </div>
              </div>

              {/* Small Synchronized Preview Thumbnail Slider */}
              {filteredProjects.length > 1 && (
                <div className="mt-8 pt-6 border-t border-border/60">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Preview Gallery
                    </span>
                    <span className="text-[11px] font-mono text-muted-foreground">
                      Click preview or arrows
                    </span>
                  </div>

                  <div className="overflow-hidden p-1 -m-1">
                    <div
                      data-testid="project-thumbnail-track"
                      className="flex gap-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        transform: `translateX(calc(-${thumbStartIndex} * ((100% + 12px) / ${VISIBLE_THUMBS})))`,
                      }}
                    >
                      {filteredProjects.map((proj, idx) => {
                        const isThumbActive = idx === safeIndex;
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => handleSelectThumb(idx)}
                            aria-label={`Select project ${proj.name}`}
                            aria-current={isThumbActive ? "true" : undefined}
                            className={`group relative flex-shrink-0 w-[calc((100%-24px)/3)] aspect-[16/10] rounded-xl overflow-hidden border transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                              isThumbActive
                                ? "border-primary ring-2 ring-primary/35 shadow-lg shadow-primary/20 opacity-100 scale-[1.02]"
                                : "border-border/80 opacity-65 hover:opacity-100 hover:border-primary/40"
                            }`}
                          >
                            <Image
                              src={proj.image}
                              alt={`${proj.name} thumbnail`}
                              fill
                              sizes="(max-width: 768px) 30vw, 150px"
                              className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#070b14]/90 via-[#070b14]/25 to-transparent" />
                            <span className="absolute inset-x-2 bottom-1.5 text-[10px] font-medium text-white truncate text-left">
                              {proj.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Enhanced Showcase Viewport + Prev / Next Navigator Arrows */}
            <div className="lg:col-span-7 relative">
              {/* Ambient Showcase Glow */}
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-[2rem] bg-gradient-to-tr from-indigo-500/20 via-purple-500/15 to-cyan-500/20 blur-2xl opacity-75 pointer-events-none"
              />

              {/* Prev Navigator Arrow */}
              {filteredProjects.length > 1 && (
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous project"
                  className="absolute -left-2 sm:-left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-card/95 border border-border shadow-xl backdrop-blur-md text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {/* Next Navigator Arrow */}
              {filteredProjects.length > 1 && (
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next project"
                  className="absolute -right-2 sm:-right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-card/95 border border-border shadow-xl backdrop-blur-md text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}

              {/* Horizontal Sliding Main Project Card Viewport */}
              <div className="relative overflow-hidden rounded-3xl">
                <div
                  data-testid="project-main-track"
                  className="flex transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transform: `translateX(-${safeIndex * 100}%)`,
                  }}
                >
                  {filteredProjects.map((project, idx) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      isActive={idx === safeIndex}
                      onOpenDetails={setModalProject}
                    />
                  ))}
                </div>
              </div>

              {/* Interactive Pagination Dots */}
              {filteredProjects.length > 1 && (
                <div className="flex items-center justify-center gap-2 mt-5">
                  {filteredProjects.map((proj, idx) => {
                    const isDotActive = idx === safeIndex;
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => handleSelectThumb(idx)}
                        aria-label={`Go to ${proj.name}`}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                          isDotActive
                            ? "w-7 bg-primary"
                            : "w-2 bg-border hover:bg-primary/50"
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            No projects found in this category.
          </div>
        )}
      </div>

      {/* Case Study / Project Details Modal */}
      {modalProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setModalProject(null)}
        >
          <div
            className="relative w-full max-w-2xl rounded-3xl border border-border bg-card shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative aspect-[16/9] w-full bg-[#0a0f1d]">
              <Image
                src={modalProject.image}
                alt={`${modalProject.name} showcase`}
                fill
                sizes="(max-width: 768px) 100vw, 672px"
                className="object-cover object-center"
              />
              <button
                type="button"
                onClick={() => setModalProject(null)}
                aria-label="Close project details"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              <div>
                <span className="inline-block text-xs font-mono text-primary mb-2">
                  {modalProject.category}
                </span>
                <h3
                  id="project-modal-title"
                  className="font-heading text-2xl font-bold text-foreground"
                >
                  {modalProject.name}
                </h3>
              </div>

              {modalProject.appQuestion && (
                <p className="text-sm font-medium text-indigo-400">
                  {modalProject.appQuestion}
                </p>
              )}

              <p className="text-sm text-muted-foreground leading-relaxed">
                {modalProject.summary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {modalProject.problem && (
                  <div className="p-4 rounded-2xl bg-surface-subtle/60 border border-border/60">
                    <span className="text-xs font-semibold text-foreground block mb-1">
                      Problem & Focus
                    </span>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {modalProject.problem}
                    </p>
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-surface-subtle/60 border border-border/60">
                  <span className="text-xs font-semibold text-foreground block mb-1">
                    Engineering Contribution
                  </span>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {modalProject.contribution}
                  </p>
                </div>
              </div>

              {modalProject.targetAudience && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Users className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>
                    <strong className="text-foreground">Target Audience:</strong>{" "}
                    {modalProject.targetAudience}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border/60">
                {modalProject.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-muted text-muted-foreground border border-border/50"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                {isExternalLiveUrl(modalProject.liveUrl) &&
                  modalProject.liveUrl && (
                    <a
                      href={modalProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
                    >
                      <span>Open Live Site</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  )}
                <a
                  href="#contact"
                  onClick={() => setModalProject(null)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-border bg-card hover:bg-accent/50 text-sm font-semibold text-foreground transition-colors"
                >
                  <span>Discuss Similar Project</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
