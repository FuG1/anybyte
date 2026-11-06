using System.ComponentModel.DataAnnotations;

namespace Anybyte.Contracts;
public record ReportDecisionRequest([Required, MinLength(3), MaxLength(2000)] string Reason,
    [Required] string Decision, [Range(1, 525600)] int? DurationMinutes = null);
