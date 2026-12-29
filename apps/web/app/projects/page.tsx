"use client";

import { useEffect, useState } from "react";

import { Button } from "../../components/ui/button";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/states";

type Project = {
    id: string;
    name: string;
    status: string;
    summary: string | null;
    target_date: string | null;
    tasks?: { id: string; status: string }[];
};

function progress(project: Project) {
    const total = project.tasks?.length ?? 0;
    const completed = project.tasks?.filter((task) => task.status === "done").length ?? 0;
    return { completed, percentage: total === 0 ? 0 : Math.round((completed / total) * 100), total };
}

/**
 * Renders owner-scoped Projects with visible derived progress and safe detach deletion.
 *
 * @returns {JSX.Element} Projects management screen.
 */
export default function ProjectsPage() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    async function loadProjects() {
        setIsLoading(true);
        try {
            const response = await fetch("/api/v1/projects");
            const result = await response.json();
            if (!response.ok) {
                setErrorMessage(result.error?.message ?? "Could not load projects.");
                return;
            }
            setProjects(result.data ?? []);
        } catch {
            setErrorMessage("Could not connect. Try again.");
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        void loadProjects();
    }, []);

    async function deleteProject(projectId: string) {
        if (!window.confirm("Delete this Project and detach its Tasks? Tasks will be kept.")) return;
        const response = await fetch(`/api/v1/projects/${projectId}`, { method: "DELETE" });
        if (response.ok) setProjects((current) => current.filter((project) => project.id !== projectId));
        else setErrorMessage("Could not delete project.");
    }

    if (isLoading) return <LoadingState label="Loading projects" />;
    if (errorMessage && projects.length === 0)
        return (
            <ErrorState description={errorMessage} onAction={() => void loadProjects()} title="Projects unavailable" />
        );

    return (
        <>
            <header className="page-header">
                <div>
                    <p className="eyebrow">Organize</p>
                    <h1>Dự án</h1>
                    <p>Nhóm các Việc theo một kết quả cần hoàn thành.</p>
                </div>
            </header>
            {errorMessage ? (
                <p aria-live="assertive" className="ui-field-error">
                    {errorMessage}
                </p>
            ) : null}
            {projects.length === 0 ? (
                <EmptyState
                    description="Create a Project when an outcome needs more than one Task."
                    title="No Projects yet"
                />
            ) : (
                <ul className="project-list" role="list">
                    {projects.map((project) => {
                        const current = progress(project);
                        return (
                            <li className="project-item" key={project.id}>
                                <div>
                                    <h2>{project.name}</h2>
                                    <p>{project.summary ?? "No summary yet."}</p>
                                    <p className="ui-field-message">
                                        Status: {project.status} · Progress: {current.completed}/{current.total} Tasks (
                                        {current.percentage}%)
                                    </p>
                                    {project.target_date ? (
                                        <p className="ui-field-message">Target: {project.target_date}</p>
                                    ) : null}
                                </div>
                                <Button onClick={() => void deleteProject(project.id)} variant="danger">
                                    Delete
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </>
    );
}
